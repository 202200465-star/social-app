import { ChangeDetectionStrategy, Component, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Comment, Post } from '../../core/models/post.models';
import { AuthService } from '../../core/services/auth.service';
import { CommentsService } from '../../core/services/comments.service';
import { PostsService } from '../../core/services/posts.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { CommentItemComponent } from '../../shared/components/comment-item.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PostCardComponent } from '../../shared/components/post-card.component';

@Component({
  selector: 'app-post-details',
  imports: [ReactiveFormsModule, RouterLink, PostCardComponent, CommentItemComponent, AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './post-details.component.html',
})
export class PostDetailsComponent implements OnInit {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();

  protected auth = inject(AuthService);
  private postsApi = inject(PostsService);
  private commentsApi = inject(CommentsService);
  private toast = inject(ToastService);
  private location = inject(Location);
  private commentBox = viewChild<ElementRef<HTMLTextAreaElement>>('commentBox');

  protected post = signal<Post | null>(null);
  protected loading = signal(true);
  protected error = signal<string | null>(null);

  protected comments = signal<Comment[]>([]);
  protected commentsLoading = signal(true);
  protected commentsError = signal<string | null>(null);
  protected commentsMore = signal(false);
  protected commentsLoadingMore = signal(false);
  private commentsPage = 1;

  protected newComment = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)] });
  protected commentForm = new FormGroup({ content: this.newComment });
  protected commentImage = signal<File | null>(null);
  protected posting = signal(false);

  ngOnInit() {
    this.loadPost();
    this.loadComments();
  }

  protected back() {
    this.location.back();
  }

  protected loadPost() {
    this.loading.set(true);
    this.error.set(null);
    this.postsApi.getById(this.id()).subscribe({
      next: (p) => { this.post.set(p); this.loading.set(false); },
      error: (err) => { this.error.set(apiErrorMessage(err, 'This post could not be loaded.')); this.loading.set(false); },
    });
  }

  protected loadComments() {
    this.commentsLoading.set(true);
    this.commentsError.set(null);
    this.commentsPage = 1;
    this.commentsApi.list(this.id(), 1).subscribe({
      next: (res) => {
        this.comments.set(res.items);
        this.commentsMore.set(res.hasMore);
        this.commentsLoading.set(false);
      },
      error: (err) => { this.commentsError.set(apiErrorMessage(err)); this.commentsLoading.set(false); },
    });
  }

  protected moreComments() {
    if (this.commentsLoadingMore()) return;
    this.commentsLoadingMore.set(true);
    this.commentsApi.list(this.id(), this.commentsPage + 1).subscribe({
      next: (res) => {
        this.commentsPage = res.page;
        const seen = new Set(this.comments().map((c) => c._id));
        this.comments.update((l) => [...l, ...res.items.filter((c) => !seen.has(c._id))]);
        this.commentsMore.set(res.hasMore);
        this.commentsLoadingMore.set(false);
      },
      error: (err) => { this.commentsLoadingMore.set(false); this.toast.error(apiErrorMessage(err)); },
    });
  }

  protected focusComment() {
    this.commentBox()?.nativeElement.focus();
  }

  /** Enter sends, Shift+Enter adds a new line. */
  protected onEnter(e: KeyboardEvent, fileInput: HTMLInputElement) {
    if (e.shiftKey) return;
    e.preventDefault();
    this.addComment(fileInput);
  }

  protected onCommentFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    if (f && !f.type.startsWith('image/')) { this.toast.error('Please choose an image file.'); input.value = ''; return; }
    if (f && f.size > 5 * 1024 * 1024) { this.toast.error('Image must be smaller than 5 MB.'); input.value = ''; return; }
    this.commentImage.set(f);
  }

  protected addComment(fileInput: HTMLInputElement) {
    this.newComment.markAsTouched();
    if (this.newComment.invalid || this.posting()) return;
    this.posting.set(true);
    this.commentsApi.create(this.id(), this.newComment.value, this.commentImage()).subscribe({
      next: (c) => {
        this.posting.set(false);
        this.newComment.reset('');
        this.commentImage.set(null);
        fileInput.value = '';
        this.bumpCount(1);
        this.toast.success('Comment added.');
        if (c) {
          // The API may return the creator as an id only; fill it in with the current user.
          const me = this.auth.user();
          if (me && (!c.commentCreator.name || c.commentCreator.name === 'Unknown user')) {
            c.commentCreator = { _id: me._id, name: me.name, username: me.username, photo: me.photo };
          }
          this.comments.update((l) => [c, ...l]);
        } else {
          this.loadComments();
        }
      },
      error: (err) => {
        this.posting.set(false);
        this.toast.error(apiErrorMessage(err, 'Could not add your comment.'));
      },
    });
  }

  protected onCommentUpdated(c: Comment) {
    this.comments.update((l) => l.map((x) => (x._id === c._id ? c : x)));
  }

  protected onCommentDeleted(id: string) {
    this.comments.update((l) => l.filter((x) => x._id !== id));
    this.bumpCount(-1);
  }

  private bumpCount(delta: number) {
    this.post.update((p) => (p ? { ...p, commentsCount: Math.max(0, p.commentsCount + delta) } : p));
  }
}
