import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { form, FormField, FormRoot, min, required, ValidationError } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FlotteService } from './flotte.service';
import { NatureCout, ProblemeValidation, SyntheseTco } from './modeles';

/** Ce que l'utilisateur est en train de saisir : le montant peut être vide. */
interface SaisieCout {
  date: string;
  nature: NatureCout;
  montant: number | null;
}

const SAISIE_VIERGE: SaisieCout = { date: '', nature: 'Carburant', montant: null };

@Component({
  selector: 'app-fiche-vehicule',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot, RouterLink, DecimalPipe],
  template: `
    <p><a routerLink="/parc">← Retour au parc</a></p>

    @if (synthese(); as s) {
      <h1>{{ s.designation }}</h1>
      <p class="sous-titre">
        {{ s.loueur }} · contrat du {{ s.dateDebutContrat }} au {{ s.dateFinContrat }}
      </p>

      <section class="synthese">
        <article>
          <span>Mois facturés</span> <strong>{{ s.moisFactures }}</strong>
        </article>
        <article>
          <span>Loyers échus</span> <strong>{{ s.loyersEchus | number: '1.2-2' }} €</strong>
        </article>
        <article>
          <span>Coûts engagés</span> <strong>{{ s.coutsEngages | number: '1.2-2' }} €</strong>
        </article>
        <article class="total">
          <span>TCO à date</span> <strong>{{ s.total | number: '1.2-2' }} €</strong>
        </article>
        <article>
          <span>Coût au kilomètre</span>
          <strong>
            @if (s.coutParKilometre !== null) {
              {{ s.coutParKilometre | number: '1.4-4' }} €/km
            } @else {
              —
            }
          </strong>
        </article>
        <article>
          <span>Km projeté fin de contrat</span>
          <strong>{{ s.kilometrageProjeteFinContrat | number: '1.0-0' }}</strong>
          <em>contractuel : {{ s.kilometrageContractuel | number: '1.0-0' }}</em>
        </article>
      </section>

      <h2>Alertes</h2>
      @for (a of s.alertes; track a.code) {
        <p class="alerte" [class.rouge]="a.niveau === 'Critique'">
          <strong>{{ a.niveau }}</strong> — {{ a.code }} : {{ a.message }}
        </p>
      } @empty {
        <p class="ok">Aucune alerte sur ce véhicule.</p>
      }

      <h2>Ajouter un coût</h2>
      <form [formRoot]="formulaire">
        <label>
          Date
          <input type="date" [formField]="formulaire.date" />
        </label>
        @if (formulaire.date().touched()) {
          @for (e of formulaire.date().errors(); track e.message) {
            <p class="erreur">{{ e.message }}</p>
          }
        }

        <label>
          Nature
          <select [formField]="formulaire.nature">
            @for (n of natures; track n) {
              <option [value]="n">{{ n }}</option>
            }
          </select>
        </label>
        @if (formulaire.nature().touched()) {
          @for (e of formulaire.nature().errors(); track e.message) {
            <p class="erreur">{{ e.message }}</p>
          }
        }

        <label>
          Montant (€)
          <input type="number" step="0.01" [formField]="formulaire.montant" />
        </label>
        @if (formulaire.montant().touched()) {
          @for (e of formulaire.montant().errors(); track e.message) {
            <p class="erreur">{{ e.message }}</p>
          }
        }

        <button type="submit" [disabled]="formulaire().submitting()">
          {{ formulaire().submitting() ? 'Enregistrement…' : 'Ajouter le coût' }}
        </button>

        @if (succes()) {
          <p class="ok">Coût enregistré.</p>
        }
        @for (e of formulaire().errors(); track e.message) {
          <p class="erreur">{{ e.message }}</p>
        }
      </form>
    } @else if (tco.error()) {
      <p class="erreur">Véhicule introuvable, ou API indisponible. Vérifiez l'identifiant.</p>
    } @else {
      <p>Chargement de la fiche…</p>
    }
  `,
  styles: `
    .sous-titre {
      color: #666;
    }
    .synthese {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.75rem;
      margin: 1rem 0;
    }
    .synthese article {
      border: 1px solid #ddd;
      border-radius: 0.5rem;
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
    }
    .synthese .total strong {
      font-size: 1.4rem;
    }
    .synthese em {
      color: #888;
      font-size: 0.8rem;
    }
    .alerte {
      border-left: 4px solid #b26a00;
      padding-left: 0.75rem;
    }
    .alerte.rouge {
      border-color: #b00020;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      max-width: 24rem;
      margin-top: 1rem;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .erreur {
      color: #b00020;
      margin: 0;
      font-size: 0.875rem;
    }
    .ok {
      color: #0a7d33;
    }
  `,
})
export class FicheVehiculeComponent {
  /** Alimentée par le paramètre de route grâce à withComponentInputBinding(). */
  readonly id = input.required<string>();

  private readonly flotte = inject(FlotteService);

  /** L'URL dépend d'un signal : changer d'identifiant relance la requête. */
  protected readonly tco = httpResource<SyntheseTco>(() => `/api/v1/vehicules/${this.id()}/tco`);

  /** hasValue() vérifié une seule fois, pour tout le template. */
  protected readonly synthese = computed<SyntheseTco | null>(() =>
    this.tco.hasValue() ? this.tco.value() : null,
  );

  protected readonly natures: NatureCout[] = [
    'Carburant',
    'Entretien',
    'Pneumatiques',
    'Assurance',
    'Sinistre',
  ];

  protected readonly succes = signal(false);

  /** ① Le modèle : un signal ordinaire. C'est la seule copie des données saisies. */
  private readonly saisie = signal<SaisieCout>(SAISIE_VIERGE);

  /** ② Le formulaire : le modèle, les règles, et ce qui se passe à l'envoi. */
  protected readonly formulaire = form(
    this.saisie,
    (champ) => {
      required(champ.date, { message: 'La date est obligatoire.' });
      required(champ.montant, { message: 'Le montant est obligatoire.' });
      min(champ.montant, 0.01, { message: 'Le montant doit être strictement positif.' });
    },
    {
      submission: {
        action: () => this.enregistrer(),
        onInvalid: () => this.succes.set(false),
      },
    },
  );

  /** ③ Appelée seulement si les règles passent. Rend les erreurs du serveur, ou rien. */
  private async enregistrer(): Promise<ValidationError.WithOptionalFieldTree[] | undefined> {
    this.succes.set(false);
    const { date, nature, montant } = this.saisie();
    try {
      await firstValueFrom(
        this.flotte.creerCout(this.id(), { date, nature, montant: montant ?? 0 }),
      );
    } catch (erreur) {
      return this.erreursServeur(erreur as HttpErrorResponse);
    }
    this.formulaire().reset({ date, nature, montant: null });
    this.succes.set(true);
    this.tco.reload(); // la synthèse repart : le TCO affiché se met à jour
    return undefined;
  }

  /** ④ Problem details (séance 2) → erreurs rattachées au bon champ. */
  private erreursServeur(erreur: HttpErrorResponse): ValidationError.WithOptionalFieldTree[] {
    const corps = erreur.error as ProblemeValidation | null;
    if (!corps?.errors) {
      return [{ kind: 'serveur', message: 'Erreur inattendue. Réessayez.' }];
    }
    const champs = {
      date: this.formulaire.date,
      nature: this.formulaire.nature,
      montant: this.formulaire.montant,
    };
    return Object.entries(corps.errors).flatMap(([nom, messages]) =>
      messages.map((message) => ({
        kind: 'serveur',
        message,
        fieldTree: champs[nom as keyof typeof champs],
      })),
    );
  }
}
