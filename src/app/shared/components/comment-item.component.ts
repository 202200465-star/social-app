import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Comment } from '../../core/models/post.models';
import { AuthService } from '../../core/services/auth.service';
import { CommentsService } from '../../core/services/comments.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { TimeAgoPipe } from '../pipes/time-ago.pipe';
import { AvatarComponent } from './avatar.component';

@Component({
  selector: 'app-comment-item',
  imports: [ReactiveFormsModule, RouterLink, AvatarComponent, TimeAgoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let c = comment();
    <div class="comment">
      <a [routerLink]="['/profile', c.commentCreator._id]"><app-avatar [name]="c.commentCreator.name" [photo]="c.commentCreator.photo" [size]="36" /></a>
      <div class="comment-main">
        @if (editing()) {
          <form class="comment-edit" [formGroup]="editForm" (ngSubmit)="save()">
            <textarea [formControl]="text" rows="2" aria-label="Edit comment" (keydown.escape)="editing.set(false)"></textarea>
            @if (text.touched && text.invalid) { <p class="field-error">Comment can't be empty.</p> }
            <div class="row gap-sm end">
              <button type="button" class="btn btn-ghost sm" (click)="editing.set(false)" [disabled]="busy()">Cancel</button>
              <button type="submit" class="btn btn-primary sm" [disabled]="busy()">
                @if (busy()) { <span class="spinner sm light"></span> } Save
              </button>
            </div>
          </form>
        } @else {
          <div class="bubble">
            <a [routerLink]="['/profile', c.commentCreator._id]" class="link-plain"><strong>{{ c.commentCreator.name }}</strong></a>
            <p>{{ c.content }}</p>
            @if (c.image) { <img [src]="c.image" alt="Comment image" loading="lazy" class="comment-img" /> }
          </div>
          <div class="comment-meta small muted">
            <time [attr.datetime]="c.createdAt" [title]="c.createdAt">{{ c.createdAt | timeAgo }}</time>
            @if (canEdit()) { <button type="button" class="link-btn" (click)="startEdit()">Edit</button> }
            @if (canDelete()) { <button type="button" class="link-btn danger" (click)="remove()" [disabled]="busy()">Delete</button> }
          </div>
        }
      </div>
    </div>
  `,
})
export class CommentItemComponent {
  private auth = inject(AuthService);
  private comments = inject(CommentsService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly comment = input.required<Comment>();
  readonly postId = input.required<string>();
  readonly postOwnerId = input<string>('');
  readonly updated = output<Comment>();
  readonly deleted = output<string>();

  protected editing = signal(false);
  protected busy = signal(false);
  protected text = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] });
  protected editForm = new FormGroup({ text: this.text });

  /** The API allows editing by the comment owner only. */
  protected canEdit = computed(() => !!this.auth.userId() && this.comment().commentCreator._id === this.auth.userId());
  /** Deleting is allowed for the comment owner or the post owner. */
  protected canDelete = computed(() => this.canEdit() || (!!this.auth.userId() && this.postOwnerId() === this.auth.userId()));

  protected startEdit() {
    this.text.setValue(this.comment().content);
    this.editing.set(true);
  }

  protected save() {
    this.text.markAsTouched();
    if (this.text.invalid || this.busy()) return;
    const content = this.text.value.trim();
    if (content === this.comment().content) return this.editing.set(false);
    this.busy.set(true);
    this.comments.update(this.postId(), this.comment()._id, content).subscribe({
      next: (c) => {
        this.busy.set(false);
        this.editing.set(false);
        this.updated.emit(c ? { ...this.comment(), ...c, commentCreator: this.comment().commentCreator } : { ...this.comment(), content });
        this.toast.success('Comment updated.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(apiErrorMessage(err, 'Could not update the comment.'));
      },
    });
  }

  protected async remove() {
    const ok = await this.confirm.ask({ title: 'Delete comment?', message: 'This comment will be permanently removed.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    this.busy.set(true);
    this.comments.delete(this.postId(), this.comment()._id).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleted.emit(this.comment()._id);
        this.toast.success('Comment deleted.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(apiErrorMessage(err, 'Could not delete the comment.'));
      },
    });
  }
}
