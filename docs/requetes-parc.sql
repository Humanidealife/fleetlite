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