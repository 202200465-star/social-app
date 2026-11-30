import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Post } from '../../core/models/post.models';
import { AuthService } from '../../core/services/auth.service';
import { FeedFilter, PostsService } from '../../core/services/posts.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PostFormComponent } from '../../shared/components/post-form.component';
import { PostListComponent } from '../../shared/components/post-list.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, PostFormComponent, PostListComponent, AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="feed-layout">
      <section class="feed-main">
        <app-post-form [compact]="true" (saved)="onCreated($event)" />

        <div class="tabs" role="tablist">
          <button type="button" role="tab" [class.active]="filter() === 'all'" [attr.aria-selected]="filter() === 'all'" (click)="setFilter('all')">
            <app-icon name="globe" [size]="18" />All posts</button>
          <button type="button" role="tab" [class.active]="filter() === 'following'" [attr.aria-selected]="filter() === 'following'" (click)="setFilter('following')">
            <app-icon name="users" [size]="18" />Following</button>
        </div>

        <app-post-list
          [posts]="posts()" [loading]="loading()" [loadingMore]="loadingMore()" [hasMore]="hasMore()" [error]="error()"
          [emptyTitle]="filter() === 'following' ? 'Your following feed is empty' : 'No posts yet'"
          [emptyText]="filter() === 'following' ? 'Follow people to see their posts here, or switch to All posts.' : 'Be the first to share something!'"
          (loadMore)="loadMore()" (retry)="load()" (removed)="onRemoved($event)">
          <a empty-action routerLink="/posts/new" class="btn btn-primary"><app-icon name="plus" [size]="18" />Create a post</a>
        </app-post-list>
      </section>

      <aside class="feed-side">
        <div class="card side-card">
          <a routerLink="/profile" class="side-user">
            <app-avatar [name]="auth.user()?.name ?? ''" [photo]="auth.user()?.photo" [size]="52" />
            <div>
              <strong>{{ auth.user()?.name }}</strong>
              @if (auth.user()?.username) { <span class="muted small">&#64;{{ auth.user()?.username }}</span> }
            </div>
          </a>
          <nav class="side-links">
            <a routerLink="/profile"><app-icon name="user" [size]="18" />My profile</a>
            <a routerLink="/posts/new"><app-icon name="plus-square" [size]="18" />Create post</a>
            <a routerLink="/change-password"><app-icon name="lock" [size]="18" />Change password</a>
          </nav>
        </div>
        <p class="muted small side-foot">Pulse · powered by the Route Posts API</p>
      </aside>
    </div>
  `,
})
export class HomeComponent implements OnInit {
  protected auth = inject(AuthService);
  private postsApi = inject(PostsService);

  protected filter = signal<FeedFilter>('all');
  protected posts = signal<Post[]>([]);
  protected loading = signal(true);
  protected loadingMore = signal(false);
  protected hasMore = signal(false);
  protected error = signal<string | null>(null);
  private page = 1;
  private sub?: Subscription;

  ngOnInit() {
    this.load();
  }

  protected setFilter(f: FeedFilter) {
    if (f === this.filter()) return;
    this.filter.set(f);
    this.load();
  }

  protected load() {
    this.sub?.unsubscribe();
    this.page = 1;
    this.loading.set(true);
    this.error.set(null);
    this.sub = this.fetch(1).subscribe({
      next: (res) => {
        this.posts.set(res.items);
        this.hasMore.set(res.hasMore);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected loadMore() {
    if (this.loadingMore() || !this.hasMore()) return;
    this.loadingMore.set(true);
    this.fetch(this.page + 1).subscribe({
      next: (res) => {
        this.page = res.page;
        const seen = new Set(this.posts().map((p) => p._id));
        this.posts.update((list) => [...list, ...res.items.filter((p) => !seen.has(p._id))]);
        this.hasMore.set(res.hasMore);
        this.loadingMore.set(false);
      },
      error: () => {
        this.hasMore.set(false);
        this.loadingMore.set(false);
      },
    });
  }

  protected onCreated(post: Post | null) {
    if (post && this.filter() === 'all') this.posts.update((list) => [post, ...list]);
    else this.load();
  }

  protected onRemoved(id: string) {
    this.posts.update((list) => list.filter((p) => p._id !== id));
  }

  private fetch(page: number) {
    return this.filter() === 'following' ? this.postsApi.getFollowingFeed(page) : this.postsApi.getAll(page);
  }
}
