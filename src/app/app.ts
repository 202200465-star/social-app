import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog.component';
import { NavbarComponent } from './shared/components/navbar.component';
import { ToastContainerComponent } from './shared/components/toast-container.component';

/** App shell: navbar + routed page + global toasts and confirm dialog. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, ToastContainerComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!isAuthPage()) { <app-navbar /> }
    <main [class.shell]="!isAuthPage()" [class.has-bottom-nav]="auth.isLoggedIn() && !isAuthPage()">
      <router-outlet />
    </main>
    <app-toast-container />
    <app-confirm-dialog />
  `,
})
export class App {
  protected auth = inject(AuthService);
  private router = inject(Router);
  private url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map((e) => (e as NavigationEnd).urlAfterRedirects)),
    { initialValue: typeof location !== 'undefined' ? location.pathname : this.router.url },
  );
  protected isAuthPage = computed(() => /^\/(login|register)/.test(this.url()));
}
