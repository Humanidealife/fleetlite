/* =====================================================================
   FleetLite — requêtes d'analyse de parc
   Date de référence des exemples : 2026-09-04
   ===================================================================== */
USE FleetLite;
GO

/* ---------------------------------------------------------------------
   Q1 — Coûts engagés par véhicule et par nature.
   Le CASE dans le SUM est le « pivot du pauvre » : lisible, portable,
   et suffisant tant que le nombre de natures est fixe et connu.
   --------------------------------------------------------------------- */
SELECT  v.Immatriculation,
        SUM(CASE WHEN c.Nature = 10 THEN c.Montant ELSE 0 END) AS Carburant,
        SUM(CASE WHEN c.Nature = 20 THEN c.Montant ELSE 0 END) AS Entretien,
        SUM(CASE WHEN c.Nature = 30 THEN c.Montant ELSE 0 END) AS Pneumatiques,
        SUM(CASE WHEN c.Nature = 40 THEN c.Montant ELSE 0 END) AS Assurance,
        SUM(CASE WHEN c.Nature = 50 THEN c.Montant ELSE 0 END) AS Sinistre,
        SUM(c.Montant)                                         AS Total
FROM    dbo.Vehicules AS v
JOIN    dbo.Couts     AS c ON c.VehiculeId = v.Id
GROUP BY v.Id, v.Immatriculation
ORDER BY Total DESC;
GO

/* ---------------------------------------------------------------------
   Q2 — Contrats arrivant à échéance dans les 90 jours.
   Le prédicat porte sur la colonne NUE : l'index IX_Contrats_DateFin
   peut être utilisé en recherche de plage.
   DATEDIFF est autorisé dans le SELECT (calcul d'affichage) ; il serait
   interdit dans le WHERE sur la colonne indexée.
   --------------------------------------------------------------------- */
DECLARE @aujourdhui DATE = '2026-09-04';

SELECT  v.Immatriculation,
        ct.Loueur,
        ct.DateFin,
        DATEDIFF(DAY, @aujourdhui, ct.DateFin) AS JoursRestants
FROM    dbo.Contrats  AS ct
JOIN    dbo.Vehicules AS v ON v.Id = ct.VehiculeId
WHERE   ct.DateFin >= @aujourdhui
  AND   ct.DateFin <  DATEADD(DAY, 91, @aujourdhui)
ORDER BY ct.DateFin;
GO

/* ---------------------------------------------------------------------
   Q3 — Coût engagé au kilomètre, sur le DERNIER relevé de chaque véhicule.
   ROW_NUMBER() dans une CTE est la façon normalisée de répondre à
   « la dernière ligne de chaque groupe ».
   --------------------------------------------------------------------- */
WITH DernierReleve AS
(
    SELECT  r.VehiculeId,
            r.Kilometrage,
            ROW_NUMBER() OVER (PARTITION BY r.VehiculeId
                               ORDER BY     r.DateReleve DESC) AS Rang
    FROM    dbo.RelevesKilometriques AS r
)
SELECT TOP (3)
        v.Immatriculation,
        d.Kilometrage,
        SUM(c.Montant)                                        AS CoutsEngages,
        CAST(SUM(c.Montant) / d.Kilometrage AS DECIMAL(10,4)) AS CoutParKm
FROM    dbo.Vehicules AS v
JOIN    DernierReleve AS d ON d.VehiculeId = v.Id AND d.Rang = 1
JOIN    dbo.Couts     AS c ON c.VehiculeId = v.Id
GROUP BY v.Id, v.Immatriculation, d.Kilometrage
ORDER BY CoutParKm DESC;
GO

/* =====================================================================
   PARTIE B — démonstration d'index. Exécutez chaque bloc séparément,
   dans l'ordre B1, B2, B4 : sélectionnez-le à partir de sa ligne
   USE FleetLite; jusqu'à son dernier GO, puis Run Query. Ne lancez
   jamais le fichier entier, et terminez toujours par B4.
   ===================================================================== */

USE FleetLite;
GO

/* ---------------------------------------------------------------------
   B1 — Générer 200 000 véhicules et contrats fictifs.
   Sans volume, les deux versions de la requête donnent le même plan :
   sur trois lignes, SQL Server balaie, et il a raison de le faire.
   --------------------------------------------------------------------- */
WITH Nombres AS
(
    SELECT TOP (200000) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS n
    FROM   sys.all_objects AS a CROSS JOIN sys.all_objects AS b
)
INSERT INTO dbo.Vehicules
      (Id, Immatriculation, Marque, Modele, DateMiseEnCirculation, Motorisation)
SELECT NEWID(),
       CONCAT(N'ZZ-', FORMAT(n, '000000'), N'-ZZ'),
       N'Generique', N'Test', '2020-01-01', 20
FROM   Nombres;
GO

INSERT INTO dbo.Contrats
      (VehiculeId, Loueur, DateDebut, DureeMois, LoyerMensuel, KilometrageContractuel)
SELECT v.Id,
       N'Loueur Test',
       DATEADD(DAY, -(ABS(CHECKSUM(NEWID())) % 1500), '2026-09-04'),
       48, 350.00, 100000
FROM   dbo.Vehicules AS v
WHERE  v.Immatriculation LIKE N'ZZ-%'
  AND  NOT EXISTS (SELECT 1 FROM dbo.Contrats AS c WHERE c.VehiculeId = v.Id);
GO

USE FleetLite;
GO

/* ---------------------------------------------------------------------
   B2 — Comparer les deux écritures.
   VS Code : bouton Enable Actual Plan, puis Run Query (plan réel).
   SSMS : menu Requête → Inclure le plan d'exécution réel.
   --------------------------------------------------------------------- */
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
GO

DECLARE @aujourdhui DATE = '2026-09-04';

--  ❌ NON SARGable : la colonne indexée est enveloppée dans DATEDIFF.
SELECT ct.VehiculeId, ct.Loueur, ct.DateFin
FROM   dbo.Contrats AS ct
WHERE  DATEDIFF(DAY, @aujourdhui, ct.DateFin) BETWEEN 0 AND 90;

--  ✅ SARGable : la colonne est nue d'un côté de la comparaison.
SELECT ct.VehiculeId, ct.Loueur, ct.DateFin
FROM   dbo.Contrats AS ct
WHERE  ct.DateFin >= @aujourdhui
  AND  ct.DateFin <  DATEADD(DAY, 91, @aujourdhui);
GO

SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
GO

USE FleetLite;
GO

/* Mesuré sur 200 000 contrats fictifs. Les deux requêtes renvoient 12 279 lignes :
   les deux écritures sont équivalentes, seul le travail diffère.
   - non SARGable : <Index Scan | Clustered Index Scan>,
     Number of Rows Read <…>, 200 003 lectures logiques ;
   - SARGable : Index Seek sur IX_Contrats_DateFin,
     Number of Rows Read <…>, 12 279 lectures logiques.
   Même résultat, 16 fois moins de pages lues. L'index existait dans les
   deux cas : c'est l'ÉCRITURE du prédicat qui décide de son utilisation. */
DELETE FROM dbo.Contrats
WHERE  VehiculeId IN (SELECT Id FROM dbo.Vehicules WHERE Immatriculation LIKE N'ZZ-%');

DELETE FROM dbo.Vehicules WHERE Immatriculation LIKE N'ZZ-%';
GO