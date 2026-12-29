import { Injectable, inject } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { AlerteVehicule, CreationCout, Page, Vehicule } from './modeles';

@Injectable({ providedIn: 'root' })
export class FlotteService {
  private readonly http = inject(HttpClient);

  /** Lectures sans paramètre : des ressources, qui partent d'elles-mêmes. */
  readonly vehicules = httpResource<Vehicule[]>(() => '/api/v1/vehicules');

  readonly alertes = httpResource<Page<AlerteVehicule>>(() => '/api/v1/alertes?taille=100');

  /** Écriture : un Observable, déclenché par une action de l'utilisateur. */
  creerCout(vehiculeId: string, corps: CreationCout) {
    return this.http.post(`/api/v1/vehicules/${vehiculeId}/couts`, corps);
  }
}
