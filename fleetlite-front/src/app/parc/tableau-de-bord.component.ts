import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FlotteService } from './flotte.service';
import { AlerteVehicule, Vehicule } from './modeles';

@Component({
  selector: 'app-tableau-de-bord',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <h1>Parc</h1>

    <section class="indicateurs">
      <article>
        <span class="valeur">{{ nbVehicules() }}</span
        ><span>véhicules</span>
      </article>
      <article class="critique">
        <span class="valeur">{{ nbCritiques() }}</span><span>alertes critiques</span>
      </article>
      <article class="vigilance">
        <span class="valeur">{{ nbVigilances() }}</span><span>en vigilance</span>
      </article>
      <article>
        <span class="valeur">{{ nbDepassements() }}</span><span>en dépassement projeté</span>
      </article>
    </section>

    <label>
      Filtrer :
      <input
        type="search"
        placeholder="immatriculation, marque…"
        [value]="filtre()"
        (input)="surFiltre($event)"
      />
    </label>

    @if (flotte.vehicules.isLoading()) {
      <p>Chargement du parc…</p>
    } @else if (flotte.vehicules.error()) {
      <p class="erreur">Impossible de charger le parc. L'API est-elle démarrée ?</p>
    } @else {
      <table>
        <thead>
          <tr>
            <th>Immatriculation</th>
            <th>Véhicule</th>
            <th>Énergie</th>
            <th>Alertes</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (v of vehiculesFiltres(); track v.id) {
            <tr>
              <td>
                <code>{{ v.immatriculation }}</code>
              </td>
              <td>{{ v.marque }} {{ v.modele }}</td>
              <td>{{ v.motorisation }}</td>
              <td>
                @for (a of alertesDe(v.id); track a.code) {
                  <span
                    class="pastille"
                    [class.rouge]="a.niveau === 'Critique'"
                    [title]="a.message"
                    >{{ a.code }}</span
                  >
                } @empty {
                  <span class="ok">—</span>
                }
              </td>
              <td><a [routerLink]="['/vehicules', v.id]">Fiche</a></td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5">Aucun véhicule ne correspond au filtre.</td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
  styles: `
    .indicateurs {
      display: flex;
      gap: 1rem;
      margin: 1rem 0;
    }
    .indicateurs article {
      border: 1px solid #ddd;
      border-radius: 0.5rem;
      padding: 0.75rem 1rem;
      display: flex;
      flex-direction: column;
    }
    .valeur {
      font-size: 1.75rem;
      font-weight: 700;
    }
    .critique .valeur {
      color: #b00020;
    }
    .vigilance .valeur {
      color: #b26a00;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    th,
    td {
      text-align: left;
      padding: 0.5rem;
      border-bottom: 1px solid #eee;
    }
    .pastille {
      font-size: 0.75rem;
      border: 1px solid #b26a00;
      color: #b26a00;
      border-radius: 1rem;
      padding: 0.1rem 0.5rem;
      margin-right: 0.25rem;
    }
    .pastille.rouge {
      border-color: #b00020;
      color: #b00020;
    }
    .erreur {
      color: #b00020;
    }
  `,
})
export class TableauDeBordComponent {
  protected readonly flotte = inject(FlotteService);

  protected readonly filtre = signal('');

  protected surFiltre(evenement: Event): void {
    this.filtre.set((evenement.target as HTMLInputElement).value);
  }

  private readonly listeVehicules = computed<Vehicule[]>(() =>
    this.flotte.vehicules.hasValue() ? this.flotte.vehicules.value() : [],
  );

  private readonly listeAlertes = computed<AlerteVehicule[]>(() =>
    this.flotte.alertes.hasValue() ? this.flotte.alertes.value().elements : [],
  );

  protected readonly vehiculesFiltres = computed<Vehicule[]>(() => {
    const f = this.filtre().trim().toLowerCase();
    const liste = this.listeVehicules();
    if (f.length === 0) return liste;
    return liste.filter(
      (v) =>
        v.immatriculation.toLowerCase().includes(f) ||
        v.marque.toLowerCase().includes(f) ||
        v.modele.toLowerCase().includes(f),
    );
  });

  protected alertesDe(vehiculeId: string): AlerteVehicule[] {
    return this.listeAlertes().filter((a) => a.vehiculeId === vehiculeId);
  }

  protected readonly nbVehicules = computed(() => this.listeVehicules().length);
  protected readonly nbCritiques = computed(
    () => this.listeAlertes().filter((a) => a.niveau === 'Critique').length,
  );
  protected readonly nbVigilances = computed(
    () => this.listeAlertes().filter((a) => a.niveau === 'Vigilance').length,
  );
  protected readonly nbDepassements = computed(
    () =>
      new Set(
        this.listeAlertes()
          .filter((a) => a.code === 'DEPASSEMENT_KM')
          .map((a) => a.vehiculeId),
      ).size,
  );
}
