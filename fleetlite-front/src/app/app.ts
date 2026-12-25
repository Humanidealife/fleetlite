import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink],
  template: `
    <header>
      <a routerLink="/parc"><strong>FleetLite</strong></a>
      <span> — gestion de flotte</span>
    </header>
    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    header {
      display: flex;
      gap: 0.5rem;
      align-items: baseline;
      padding: 1rem;
      border-bottom: 1px solid #ddd;
    }
    main {
      padding: 1rem;
      max-width: 1100px;
    }
  `,
})
export class App {}
