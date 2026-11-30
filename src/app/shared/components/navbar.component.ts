import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from './avatar.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, IconComponent, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'menuOpen.set(false)' },
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a routerLink="/" class="brand" aria-label="Pulse home">
          <span class="brand-mark">P</span><span class="brand-name">Pulse</span>
        </a>

        @if (auth.isLoggedIn()) {
          <nav class="nav-links" aria-label="Main">
            <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link">
              <app-icon name="home" /><span>Home</span></a>
            <a routerLink="/posts/new" routerLinkActive="active" class="nav-link">
              <app-icon name="plus-square" /><span>Create</span></a>
            <a routerLink="/profile" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link">
              <app-icon name="user" /><span>My Profile</span></a>
            <a routerLink="/change-password" routerLinkActive="active" class="nav-link">
              <app-icon name="lock" /><span>Password</span></a>
          </nav>

          <div class="user-menu">
            <button type="button" class="user-chip" (click)="toggleMenu($event)" [attr.aria-expanded]="menuOpen()" aria-haspopup="menu">
              <app-avatar [name]="auth.user()?.name ?? ''" [photo]="auth.user()?.photo" [size]="32" />
              <span class="user-chip-name">{{ firstName() }}</span>
            </button>
            @if (menuOpen()) {
              <div class="dropdown" role="menu" (click)="$event.stopPropagation()">
                <div class="dropdown-head">
                  <strong>{{ auth.user()?.name }}</strong>
                  @if (auth.user()?.username) { <span class="muted">&#64;{{ auth.user()?.username }}</span> }
                </div>
                <a routerLink="/profile" class="dropdown-item" (click)="menuOpen.set(false)" role="menuitem"><app-icon name="user" [size]="18" />My profile</a>
                <a routerLink="/change-password" class="dropdown-item" (click)="menuOpen.set(false)" role="menuitem"><app-icon name="lock" [size]="18" />Change password</a>
                <button type="button" class="dropdown-item danger" (click)="logout()" role="menuitem"><app-icon name="log-out" [size]="18" />Log out</button>
              </div>
            }
          </div>
        } @else {
          <div class="guest-actions">
            <a routerLink="/login" class="btn btn-ghost">Log in</a>
            <a routerLink="/register" class="btn btn-primary">Sign up</a>
          </div>
        }
      </div>
    </header>

    @if (auth.isLoggedIn()) {
      <nav class="bottom-nav" aria-label="Main mobile">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="home" [size]="22" /><span>Home</span></a>
        <a routerLink="/posts/new" routerLinkActive="active"><app-icon name="plus-square" [size]="22" /><span>Create</span></a>
        <a routerLink="/profile" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="user" [size]="22" /><span>Profile</span></a>
        <a routerLink="/change-password" routerLinkActive="active"><app-icon name="lock" [size]="22" /><span>Password</span></a>
        <button type="button" (click)="logout()"><app-icon name="log-out" [size]="22" /><span>Logout</span></button>
      </nav>
    }
  `,
})
export class NavbarComponent {
  protected auth = inject(AuthService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  protected menuOpen = signal(false);

  protected firstName() {
    return (this.auth.user()?.name ?? '').split(' ')[0] || 'Account';
  }

  protected toggleMenu(e: Event) {
    e.stopPropagation();
    this.menuOpen.update((v) => !v);
  }

  protected async logout() {
    this.menuOpen.set(false);
    const ok = await this.confirm.ask({ title: 'Log out?', message: 'You will need to sign in again to see your feed.', confirmText: 'Log out' });
    if (!ok) return;
    this.auth.logout();
    this.toast.info('You have been logged out.');
  }
}
