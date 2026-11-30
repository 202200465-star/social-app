import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Post } from '../../core/models/post.models';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { PostsService } from '../../core/services/posts.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { TimeAgoPipe } from '../pipes/time-ago.pipe';
import { AvatarComponent } from './avatar.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-post-card',
  imports: [RouterLink, AvatarComponent, IconComponent, TimeAgoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'menuOpen.set(false)' },
  template: `
    @let p = post();
    <article class="card post" [class.post-detail]="detail()">
      <header class="post-head">
        <a [routerLink]="['/profile', p.user._id]" class="post-author">
          <app-avatar [name]="p.user.name" [photo]="p.user.photo" [size]="44" />
          <div>
            <strong>{{ p.user.name }}</strong>
            <span class="muted small">
              @if (p.user.username) { &#64;{{ p.user.username }} · }
              <time [attr.datetime]="p.createdAt" [title]="fullDate()">{{ p.createdAt | timeAgo }}</time>
            </span>
          </div>
        </a>

        @if (isOwner()) {
          <div class="menu-wrap">
            <button type="button" class="icon-btn" (click)="toggleMenu($event)" aria-label="Post options" [attr.aria-expanded]="menuOpen()">
              <app-icon name="more" />
            </button>
            @if (menuOpen()) {
              <div class="dropdown dropdown-right" role="menu" (click)="$event.stopPropagation()">
                <a class="dropdown-item" [routerLink]="['/posts', p._id, 'edit']" role="menuitem"><app-icon name="edit" [size]="18" />Edit post</a>
                <button type="button" class="dropdown-item danger" (click)="remove()" role="menuitem"><app-icon name="trash" [size]="18" />Delete post</button>
              </div>
            }
          </div>
        }
      </header>

      @if (p.body) {
        @if (detail()) {
          <p class="post-body">{{ p.body }}</p>
        } @else {
          <a [routerLink]="['/posts', p._id]" class="post-body link-plain">{{ p.body }}</a>
        }
      }

      @if (p.image) {
        <a [routerLink]="detail() ? null : ['/posts', p._id]" class="post-media">
          <img [src]="p.image" alt="Post image" loading="lazy" />
        </a>
      }

      @if (p.sharedPost; as s) {
        <a [routerLink]="['/posts', s._id]" class="shared-post">
          <div class="shared-head"><app-avatar [name]="s.user.name" [photo]="s.user.photo" [size]="24" /><strong>{{ s.user.name }}</strong></div>
          @if (s.body) { <p>{{ s.body }}</p> }
          @if (s.image) { <img [src]="s.image" alt="Shared post image" loading="lazy" /> }
        </a>
      }

      <div class="post-stats muted small">
        <span>{{ likesCount() }} {{ likesCount() === 1 ? 'like' : 'likes' }}</span>
        <span>{{ p.commentsCount }} {{ p.commentsCount === 1 ? 'comment' : 'comments' }}</span>
      </div>

      <footer class="post-actions">
        <button type="button" class="action" [class.liked]="liked()" (click)="toggleLike()" [disabled]="liking()" [attr.aria-pressed]="liked()">
          <app-icon name="heart" [size]="19" /><span>{{ liked() ? 'Liked' : 'Like' }}</span>
        </button>
        @if (detail()) {
          <button type="button" class="action" (click)="commentClick.emit()"><app-icon name="message" [size]="19" /><span>Comment</span></button>
        } @else {
          <a class="action" [routerLink]="['/posts', p._id]"><app-icon name="message" [size]="19" /><span>Comments</span></a>
          <a class="action" [routerLink]="['/posts', p._id]"><app-icon name="external" [size]="19" /><span>Open</span></a>
        }
      </footer>

      @if (!detail() && p.topComment; as c) {
        <a class="top-comment" [routerLink]="['/posts', p._id]">
          <app-avatar [name]="c.commentCreator.name" [photo]="c.commentCreator.photo" [size]="28" />
          <div class="bubble"><strong>{{ c.commentCreator.name }}</strong><span>{{ c.content }}</span></div>
        </a>
      }
    </article>
  `,
})
export class PostCardComponent {
  private auth = inject(AuthService);
  private posts = inject(PostsService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly post = input.required<Post>();
  /** Detail mode: no "open" link, body not clickable. */
  readonly detail = input(false);
  readonly deleted = output<string>();
  readonly commentClick = output<void>();

  protected menuOpen = signal(false);
  protected liking = signal(false);
  protected isOwner = computed(() => !!this.auth.userId() && this.post().user._id === this.auth.userId());
  protected liked = linkedSignal(() => !!this.auth.userId() && this.post().likes.includes(this.auth.userId()!));
  protected likesCount = linkedSignal(() => this.post().likesCount);
  protected fullDate = computed(() => new Date(this.post().createdAt).toLocaleString());

  protected toggleMenu(e: Event) {
    e.stopPropagation();
    this.menuOpen.update((v) => !v);
  }

  protected toggleLike() {
    const wasLiked = this.liked();
    this.liked.set(!wasLiked);
    this.likesCount.update((n) => Math.max(0, n + (wasLiked ? -1 : 1)));
    this.liking.set(true);
    this.posts.toggleLike(this.post()._id).subscribe({
      next: () => this.liking.set(false),
      error: (err) => {
        this.liked.set(wasLiked);
        this.likesCount.update((n) => Math.max(0, n + (wasLiked ? 1 : -1)));
        this.liking.set(false);
        this.toast.error(apiErrorMessage(err, 'Could not update like.'));
      },
    });
  }

  protected async remove() {
    this.menuOpen.set(false);
    const ok = await this.confirm.ask({
      title: 'Delete this post?',
      message: 'This permanently removes the post and its comments. This cannot be undone.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    const id = this.post()._id;
    this.posts.delete(id).subscribe({
      next: () => {
        this.toast.success('Post deleted.');
        this.deleted.emit(id);
        if (this.detail()) this.router.navigate(['/']);
      },
      error: (err) => this.toast.error(apiErrorMessage(err, 'Could not delete the post.')),
    });
  }
}
