import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Post } from '../../core/models/post.models';
import { InfiniteScrollDirective } from '../directives/infinite-scroll.directive';
import { IconComponent } from './icon.component';
import { PostCardComponent } from './post-card.component';

/** Feed list with skeleton, error, empty and infinite-scroll states. */
@Component({
  selector: 'app-post-list',
  imports: [PostCardComponent, IconComponent, InfiniteScrollDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      @for (i of [1, 2, 3]; track i) {
        <div class="card post skeleton-card" aria-hidden="true">
          <div class="row gap"><div class="sk sk-circle"></div><div class="grow"><div class="sk sk-line w40"></div><div class="sk sk-line w25"></div></div></div>
          <div class="sk sk-line"></div><div class="sk sk-line w80"></div><div class="sk sk-block"></div>
        </div>
      }
    } @else if (error()) {
      <div class="card state">
        <div class="state-icon error"><app-icon name="alert" [size]="26" /></div>
        <h3>Couldn't load posts</h3>
        <p class="muted">{{ error() }}</p>
        <button type="button" class="btn btn-primary" (click)="retry.emit()"><app-icon name="refresh" [size]="18" />Try again</button>
      </div>
    } @else if (!posts().length) {
      <div class="card state">
        <div class="state-icon"><app-icon name="inbox" [size]="26" /></div>
        <h3>{{ emptyTitle() }}</h3>
        <p class="muted">{{ emptyText() }}</p>
        <ng-content select="[empty-action]" />
      </div>
    } @else {
      <div class="post-stack">
        @for (p of posts(); track p._id) {
          <app-post-card [post]="p" (deleted)="removed.emit($event)" />
        }
      </div>
      @if (hasMore()) {
        <div class="load-more" appInfiniteScroll (reached)="!loadingMore() && loadMore.emit()">
          @if (loadingMore()) { <span class="spinner"></span> }
          @else { <button type="button" class="btn btn-ghost" (click)="loadMore.emit()">Load more</button> }
        </div>
      } @else {
        <p class="end-note muted small">You're all caught up ✨</p>
      }
    }
  `,
})
export class PostListComponent {
  readonly posts = input.required<Post[]>();
  readonly loading = input(false);
  readonly loadingMore = input(false);
  readonly hasMore = input(false);
  readonly error = input<string | null>(null);
  readonly emptyTitle = input('No posts yet');
  readonly emptyText = input('When posts are shared, they will show up here.');
  readonly loadMore = output<void>();
  readonly retry = output<void>();
  readonly removed = output<string>();
}
