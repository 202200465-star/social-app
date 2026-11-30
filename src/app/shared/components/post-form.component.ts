import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, OnDestroy, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Post } from '../../core/models/post.models';
import { AuthService } from '../../core/services/auth.service';
import { PostsService } from '../../core/services/posts.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { AvatarComponent } from './avatar.component';
import { IconComponent } from './icon.component';

const MAX_IMAGE_MB = 5;
export const MAX_POST_LENGTH = 5000;

/** Create / edit post form. Pass `post` to edit; leave empty to create. */
@Component({
  selector: 'app-post-form',
  imports: [ReactiveFormsModule, AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card composer" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="composer-row">
        <app-avatar [name]="auth.user()?.name ?? ''" [photo]="auth.user()?.photo" [size]="44" />
        <textarea [formControl]="body" [placeholder]="placeholder()" [rows]="compact() ? 2 : 5" class="composer-input"
          [attr.maxlength]="maxLength" aria-label="Post text"></textarea>
      </div>

      @if (preview()) {
        <div class="composer-preview">
          <img [src]="preview()" alt="Selected image preview" />
          <button type="button" class="icon-btn overlay" (click)="clearImage()" aria-label="Remove image"><app-icon name="x" [size]="18" /></button>
        </div>
      }

      @if (fileError()) { <p class="field-error">{{ fileError() }}</p> }
      @if (submitted() && isEmpty()) { <p class="field-error">Write something or add an image.</p> }

      <div class="composer-bar">
        <input #file type="file" accept="image/*" hidden (change)="onFile($event)" />
        <button type="button" class="btn btn-soft" (click)="file.click()">
          <app-icon name="image" [size]="18" />{{ preview() ? 'Change photo' : 'Photo' }}
        </button>
        <span class="muted small counter" [class.warn]="remaining() < 100">{{ remaining() }}</span>
        @if (post()) {
          <button type="button" class="btn btn-ghost" (click)="cancelled.emit()" [disabled]="saving()">Cancel</button>
        }
        <button type="submit" class="btn btn-primary" [disabled]="saving()">
          @if (saving()) { <span class="spinner sm light"></span> }
          {{ post() ? 'Save changes' : 'Post' }}
        </button>
      </div>
    </form>
  `,
})
export class PostFormComponent implements OnDestroy {
  protected auth = inject(AuthService);
  private posts = inject(PostsService);
  private toast = inject(ToastService);
  private fileInput = viewChild<ElementRef<HTMLInputElement>>('file');

  readonly post = input<Post | null>(null);
  readonly compact = input(false);
  readonly saved = output<Post | null>();
  readonly cancelled = output<void>();

  protected readonly maxLength = MAX_POST_LENGTH;
  protected body = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(MAX_POST_LENGTH)] });
  protected form = new FormGroup({ body: this.body });
  private bodyValue = signal('');
  protected image = signal<File | null>(null);
  protected preview = signal<string | null>(null);
  protected removeExisting = signal(false);
  protected fileError = signal<string | null>(null);
  protected saving = signal(false);
  protected submitted = signal(false);

  protected remaining = computed(() => MAX_POST_LENGTH - this.bodyValue().length);
  protected isEmpty = computed(() => !this.bodyValue().trim() && !this.preview());
  protected placeholder = computed(() =>
    this.post() ? 'Update your post…' : `What's on your mind, ${(this.auth.user()?.name ?? '').split(' ')[0] || 'friend'}?`,
  );

  constructor() {
    this.body.valueChanges.subscribe((v) => this.bodyValue.set(v));
    // Prefill when editing.
    effect(() => {
      const p = this.post();
      if (!p) return;
      this.body.setValue(p.body ?? '');
      this.preview.set(p.image ?? null);
      this.image.set(null);
      this.removeExisting.set(false);
    });
  }

  protected onFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    this.fileError.set(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) return this.fileError.set('Please choose an image file.');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return this.fileError.set(`Image must be smaller than ${MAX_IMAGE_MB} MB.`);
    this.revoke();
    this.image.set(file);
    this.preview.set(URL.createObjectURL(file));
    this.removeExisting.set(false);
  }

  protected clearImage() {
    this.revoke();
    if (this.post()?.image && !this.image()) this.removeExisting.set(true);
    this.image.set(null);
    this.preview.set(null);
    const el = this.fileInput()?.nativeElement;
    if (el) el.value = '';
  }

  protected submit() {
    this.submitted.set(true);
    if (this.isEmpty() || this.body.invalid || this.saving()) return;
    this.saving.set(true);
    const existing = this.post();
    const req = existing
      ? this.posts.update(existing._id, { body: this.body.value, image: this.image(), removeImage: this.removeExisting() })
      : this.posts.create({ body: this.body.value, image: this.image() });

    req.subscribe({
      next: (post) => {
        this.saving.set(false);
        this.toast.success(existing ? 'Post updated.' : 'Post published.');
        if (!existing) this.reset();
        this.saved.emit(post);
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(apiErrorMessage(err, existing ? 'Could not update the post.' : 'Could not publish the post.'));
      },
    });
  }

  private reset() {
    this.body.reset('');
    this.submitted.set(false);
    this.clearImage();
    this.removeExisting.set(false);
  }

  private revoke() {
    const p = this.preview();
    if (p?.startsWith('blob:')) URL.revokeObjectURL(p);
  }

  ngOnDestroy() {
    this.revoke();
  }
}
