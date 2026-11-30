import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IconComponent } from './icon.component';

/** Password input with a show/hide toggle, bound to a reactive FormControl. */
@Component({
  selector: 'app-password-field',
  imports: [ReactiveFormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="input-wrap" [class.invalid]="invalid()">
      <app-icon name="lock" [size]="18" class="input-lead" />
      <input [id]="inputId()" [type]="visible() ? 'text' : 'password'" [formControl]="control()"
        [placeholder]="placeholder()" [attr.autocomplete]="autocomplete()" />
      <button type="button" class="input-trail" (click)="visible.set(!visible())"
        [attr.aria-label]="visible() ? 'Hide password' : 'Show password'">
        <app-icon [name]="visible() ? 'eye-off' : 'eye'" [size]="18" />
      </button>
    </div>
  `,
})
export class PasswordFieldComponent {
  readonly control = input.required<FormControl<string>>();
  readonly inputId = input('password');
  readonly placeholder = input('••••••••');
  readonly autocomplete = input('current-password');
  readonly invalid = input(false);
  protected visible = signal(false);
}
