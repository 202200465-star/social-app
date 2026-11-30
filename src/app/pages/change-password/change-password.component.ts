import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { IconComponent } from '../../shared/components/icon.component';
import { PasswordFieldComponent } from '../../shared/components/password-field.component';
import { differentFrom, matchFields, passwordRules, STRONG_PASSWORD } from '../../shared/validators';

type Field = 'password' | 'newPassword' | 'confirmPassword';

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule, IconComponent, PasswordFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-narrow">
      <div class="page-head">
        <div class="head-icon"><app-icon name="shield" [size]="22" /></div>
        <div><h1>Change password</h1><p class="muted small">Use a strong password you don't use anywhere else.</p></div>
      </div>

      <form class="card form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (serverError()) {
          <div class="alert alert-error" role="alert"><app-icon name="alert" [size]="18" />{{ serverError() }}</div>
        }
        @if (success()) {
          <div class="alert alert-success" role="status"><app-icon name="check" [size]="18" />Password changed. You stay signed in with a refreshed session.</div>
        }

        <div class="field">
          <label for="current">Current password</label>
          <app-password-field [control]="form.controls.password" inputId="current" [invalid]="show('password')" />
          @if (show('password')) { <p class="field-error">Current password is required.</p> }
        </div>

        <div class="field">
          <label for="new">New password</label>
          <app-password-field [control]="form.controls.newPassword" inputId="new" autocomplete="new-password" [invalid]="show('newPassword')" />
          @if (show('newPassword')) { <p class="field-error">{{ error('newPassword') }}</p> }
        </div>

        <ul class="pw-rules">
          @for (r of rules(); track r.label) {
            <li [class.ok]="r.ok"><app-icon [name]="r.ok ? 'check' : 'x'" [size]="14" />{{ r.label }}</li>
          }
        </ul>

        <div class="field">
          <label for="confirm">Confirm new password</label>
          <app-password-field [control]="form.controls.confirmPassword" inputId="confirm" autocomplete="new-password" [invalid]="show('confirmPassword')" />
          @if (show('confirmPassword')) { <p class="field-error">{{ error('confirmPassword') }}</p> }
        </div>

        <div class="row end gap-sm">
          <button type="button" class="btn btn-ghost" (click)="form.reset()" [disabled]="loading()">Clear</button>
          <button type="submit" class="btn btn-primary" [disabled]="loading()">
            @if (loading()) { <span class="spinner sm light"></span> Updating… } @else { Update password }
          </button>
        </div>
      </form>
    </div>
  `,
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder).nonNullable;
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  protected loading = signal(false);
  protected serverError = signal<string | null>(null);
  protected success = signal(false);

  protected form = this.fb.group(
    {
      password: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.pattern(STRONG_PASSWORD)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [matchFields('newPassword', 'confirmPassword'), differentFrom('password', 'newPassword')] },
  );

  private pwd = toSignal(this.form.controls.newPassword.valueChanges, { initialValue: '' });
  protected rules = computed(() => passwordRules(this.pwd() ?? ''));

  protected show(name: Field) {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected error(name: Field): string {
    const e = this.form.controls[name].errors ?? {};
    if (e['required']) return 'This field is required.';
    if (e['pattern']) return 'Password does not meet all the requirements.';
    if (e['sameAsOld']) return 'New password must be different from the current one.';
    if (e['mismatch']) return 'Passwords do not match.';
    return 'Invalid value.';
  }

  protected submit() {
    this.form.markAllAsTouched();
    this.serverError.set(null);
    this.success.set(false);
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    const { password, newPassword } = this.form.getRawValue();
    this.auth.changePassword({ password, newPassword }).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set(true);
        this.form.reset();
        this.toast.success('Password changed successfully.');
      },
      error: (err) => {
        this.loading.set(false);
        const msg = apiErrorMessage(err, 'Could not change your password.');
        this.serverError.set(msg);
        this.toast.error(msg);
      },
    });
  }
}
