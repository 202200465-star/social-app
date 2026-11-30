import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-narrow">
      <div class="card state">
        <div class="state-big">404</div>
        <h3>Page not found</h3>
        <p class="muted">The page you're looking for doesn't exist or was moved.</p>
        <a routerLink="/" class="btn btn-primary"><app-icon name="home" [size]="18" />Go home</a>
      </div>
    </div>
  `,
})
export class NotFoundComponent {}
