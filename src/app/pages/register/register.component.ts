import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Gender } from '../../core/models/user.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { IconComponent } from '../../shared/components/icon.component';
import { PasswordFieldComponent } from '../../shared/components/password-field.component';
import { matchFields, minAge, passwordRules, STRONG_PASSWORD } from '../../shared/validators';

type Field = 'name' | 'username' | 'email' | 'dateOfBirth' | 'gender' | 'password' | 'rePassword';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, PasswordFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private fb = inject(FormBuilder).nonNullable;
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  protected loading = signal(false);
  protected serverError = signal<string | null>(null);
  protected readonly today = new Date().toISOString().slice(0, 10);

  protected form = this.fb.group(
    {
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/^[A-Za-z0-9_.]+$/)]],
      email: ['', [Validators.required, Validators.email]],
      dateOfBirth: ['', [Validators.required, minAge(13)]],
      gender: ['' as Gender | '', [Validators.required]],
      password: ['', [Validators.required, Validators.pattern(STRONG_PASSWORD)]],
      rePassword: ['', [Validators.required]],
    },
    { validators: matchFields('password', 'rePassword') },
  );

  private pwd = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected rules = computed(() => passwordRules(this.pwd()));

  protected show(name: Field) {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected error(name: Field): string {
    const e = this.form.controls[name].errors ?? {};
    if (e['required']) return 'This field is required.';
    if (name === 'email') return 'Enter a valid email address.';
    if (e['minlength']) return `Must be at least ${e['minlength'].requiredLength} characters.`;
    if (e['maxlength']) return `Must be at most ${e['maxlength'].requiredLength} characters.`;
    if (name === 'username' && e['pattern']) return 'Use letters, numbers, dots or underscores only.';
    if (name === 'password' && e['pattern']) return 'Password does not meet all the requirements below.';
    if (e['mismatch']) return 'Passwords do not match.';
    if (e['minAge']) return `You must be at least ${e['minAge'].min} years old.`;
    if (e['date']) return 'Enter a valid date.';
    return 'Invalid value.';
  }

  protected submit() {
    this.form.markAllAsTouched();
    this.serverError.set(null);
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    const v = this.form.getRawValue();
    this.auth
      .signup({
        name: v.name.trim(),
        username: v.username.trim(),
        email: v.email.trim(),
        dateOfBirth: v.dateOfBirth,
        gender: v.gender as Gender,
        password: v.password,
        rePassword: v.rePassword,
      })
      .subscribe({
        next: (data) => {
          this.loading.set(false);
          if (data.token) {
            this.toast.success('Account created — welcome to Pulse!');
            this.router.navigate(['/']);
          } else {
            this.toast.success('Account created. Please log in.');
            this.router.navigate(['/login']);
          }
        },
        error: (err) => {
          this.loading.set(false);
          const msg = apiErrorMessage(err, 'Could not create your account.');
          this.serverError.set(msg);
          this.toast.error(msg);
        },
      });
  }
}
