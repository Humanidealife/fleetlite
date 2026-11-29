using FleetLite.Domaine;

using Microsoft.EntityFrameworkCore;

namespace FleetLite.Api.Donnees;

public sealed class DepotFlotteSql(FleetLiteContext contexte) : IDepotFlotte
{
    public async Task<IReadOnlyList<Vehicule>> ListerVehiculesAsync(CancellationToken ct)
        => await contexte.Vehicules
            .AsNoTracking()
            .OrderBy(v => v.Immatriculation)
            .Select(v => new Vehicule(
                v.Id, v.Immatriculation, v.Marque, v.Modele,
                v.DateMiseEnCirculation, v.Motorisation))
            .ToListAsync(ct);

    public async Task<DossierVehicule?> TrouverDossierAsync(Guid vehiculeId, CancellationToken ct)
    {
        Vehicule? vehicule = await contexte.Vehicules
            .AsNoTracking()
            .Where(v => v.Id == vehiculeId)
            .Select(v => new Vehicule(
                v.Id, v.Immatriculation, v.Marque, v.Modele,
                v.DateMiseEnCirculation, v.Motorisation))
            .FirstOrDefaultAsync(ct);

        if (vehicule is null) return null;

        Contrat? contrat = await contexte.Contrats
            .AsNoTracking()
            .Where(c => c.VehiculeId == vehiculeId)
            .Select(c => new Contrat(
                c.VehiculeId, c.Loueur, c.DateDebut,
                c.DureeMois, c.LoyerMensuel, c.KilometrageContractuel))
            .FirstOrDefaultAsync(ct);

        if (contrat is null) return null;

        List<Cout> couts = await contexte.Couts
            .AsNoTracking()
            .Where(c => c.VehiculeId == vehiculeId)
            .OrderBy(c => c.DateCout)
            .Select(c => new Cout(c.Id, c.VehiculeId, c.DateCout, c.Nature, c.Montant))
            .ToListAsync(ct);

        int kilometrage = await contexte.Releves
            .AsNoTracking()
            .Where(r => r.VehiculeId == vehiculeId)
            .OrderByDescending(r => r.DateReleve)
            .Select(r => r.Kilometrage)
            .FirstOrDefaultAsync(ct);

        return new DossierVehicule(vehicule, contrat, couts, kilometrage);
    }

    public async Task<IReadOnlyList<DossierVehicule>> ListerDossiersAsync(CancellationToken ct)
    {
        // Quatre requêtes AU TOTAL, quel que soit le nombre de véhicules.
        // Surtout pas une boucle sur TrouverDossierAsync : ce serait 4 x N requêtes.
        List<Vehicule> vehicules = await contexte.Vehicules
            .AsNoTracking()
            .OrderBy(v => v.Immatriculation)
            .Select(v => new Vehicule(
                v.Id, v.Immatriculation, v.Marque, v.Modele,
                v.DateMiseEnCirculation, v.Motorisation))
            .ToListAsync(ct);

        Dictionary<Guid, Contrat> contrats = await contexte.Contrats
            .AsNoTracking()
            .Select(c => new Contrat(
                c.VehiculeId, c.Loueur, c.DateDebut,
                c.DureeMois, c.LoyerMensuel, c.KilometrageContractuel))
            .ToDictionaryAsync(c => c.VehiculeId, ct);

        List<Cout> tousLesCouts = await contexte.Couts
            .AsNoTracking()
            .Select(c => new Cout(c.Id, c.VehiculeId, c.DateCout, c.Nature, c.Montant))
            .ToListAsync(ct);

        Dictionary<Guid, IReadOnlyList<Cout>> coutsParVehicule = tousLesCouts
            .GroupBy(c => c.VehiculeId)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<Cout>)g.OrderBy(c => c.Date).ToList());

        var releves = await contexte.Releves
            .AsNoTracking()
            .OrderBy(r => r.VehiculeId).ThenByDescending(r => r.DateReleve)
            .Select(r => new { r.VehiculeId, r.Kilometrage })
            .ToListAsync(ct);

        Dictionary<Guid, int> kilometrages = releves
            .GroupBy(r => r.VehiculeId)
            .ToDictionary(g => g.Key, g => g.First().Kilometrage);

        var dossiers = new List<DossierVehicule>();
        foreach (Vehicule v in vehicules)
        {
            if (!contrats.TryGetValue(v.Id, out Contrat? contrat)) continue;

            dossiers.Add(new DossierVehicule(
                v,
                contrat,
                coutsParVehicule.GetValueOrDefault(v.Id, []),
                kilometrages.GetValueOrDefault(v.Id)));
        }

        return dossiers;
    }

    public async Task<Cout?> TrouverCoutAsync(Guid vehiculeId, Guid coutId, CancellationToken ct)
        => await contexte.Couts
            .AsNoTracking()
            .Where(c => c.VehiculeId == vehiculeId && c.Id == coutId)
            .Select(c => new Cout(c.Id, c.VehiculeId, c.DateCout, c.Nature, c.Montant))
            .FirstOrDefaultAsync(ct);

    public async Task AjouterCoutAsync(Cout cout, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(cout);

        contexte.Couts.Add(new Entites.CoutEntite
        {
            Id = cout.Id,
            VehiculeId = cout.VehiculeId,
            DateCout = cout.Date,
            Nature = cout.Nature,
            Montant = cout.Montant,
        });

        await contexte.SaveChangesAsync(ct);
    }
}