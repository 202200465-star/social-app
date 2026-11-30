import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmService } from '../../core/services/confirm.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-confirm-dialog',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'confirm.close(false)' },
  template: `
    @if (confirm.state(); as s) {
      <div class="backdrop" (click)="confirm.close(false)">
        <div class="dialog" role="alertdialog" aria-modal="true" [attr.aria-label]="s.title" (click)="$event.stopPropagation()">
          <div class="dialog-icon" [class.danger]="s.danger"><app-icon [name]="s.danger ? 'trash' : 'info'" [size]="22" /></div>
          <h3>{{ s.title }}</h3>
          <p>{{ s.message }}</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" (click)="confirm.close(false)">{{ s.cancelText ?? 'Cancel' }}</button>
            <button type="button" class="btn" [class.btn-danger]="s.danger" [class.btn-primary]="!s.danger"
              (click)="confirm.close(true)" autofocus>{{ s.confirmText ?? 'Confirm' }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  protected confirm = inject(ConfirmService);
}
