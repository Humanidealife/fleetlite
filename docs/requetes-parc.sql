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