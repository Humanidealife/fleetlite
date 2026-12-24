import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'parc' },
  {
    path: 'parc',
    loadComponent: () =>
      import('./parc/tableau-de-bord.component').then((m) => m.TableauDeBordComponent),
    title: 'Parc — FleetLite',
  },
  { path: '**', redirectTo: 'parc' },
];
