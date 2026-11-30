import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { map, Observable, Subscription } from 'rxjs';
import { Post } from '../../core/models/post.models';
import { User } from '../../core/models/user.models';
import { AuthService } from '../../core/services/auth.service';
import { PostsService } from '../../core/services/posts.service';
import { ToastService } from '../../core/services/toast.service';
import { UserProfileResult, UsersService } from '../../core/services/users.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PostListComponent } from '../../shared/components/post-list.component';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, DatePipe, AvatarComponent, IconComponent, PostListComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.component.html',
})
export class ProfileComponent {
  /** Optional `:id` route param. Missing → the signed-in user's own profile. */
  readonly id = input<string | undefined>();

  private auth = inject(AuthService);
  private users = inject(UsersService);
  private postsApi = inject(PostsService);
  private toast = inject(ToastService);

  protected user = signal<User | null>(null);
  protected loading = signal(true);
  protected error = signal<string | null>(null);
  protected isFollowing = signal(false);
  protected followBusy = signal(false);
  protected followersCount = signal(0);
  protected uploading = signal(false);

  protected posts = signal<Post[]>([]);
  protected postsLoading = signal(true);
  protected postsLoadingMore = signal(false);
  protected postsError = signal<string | null>(null);
  protected postsMore = signal(false);
  protected postsTotal = signal(0);
  private page = 1;
  private subs = new Subscription();

  protected targetId = computed(() => this.id() || this.auth.userId() || '');
  protected isMe = computed(() => !!this.auth.userId() && this.targetId() === this.auth.userId());
  protected followingCount = computed(() => {
    const u = this.user();
    return u?.followingCount ?? u?.following?.length ?? 0;
  });

  constructor() {
    // Reload whenever the route param (or the resolved own id) changes.
    effect(() => {
      const id = this.targetId();
      untracked(() => (id ? this.load() : this.waitForMe()));
    });
  }

  protected load() {
    this.subs.unsubscribe();
    this.subs = new Subscription();
    this.loading.set(true);
    this.error.set(null);
    const id = this.targetId();

    const profile$: Observable<UserProfileResult> = this.isMe()
      ? this.auth.refreshProfile().pipe(map((user) => ({ user })))
      : this.users.getProfile(id);

    this.subs.add(
      profile$.subscribe({
        next: ({ user, isFollowing }) => {
          this.user.set(user);
          this.followersCount.set(user.followersCount ?? user.followers?.length ?? 0);
          const me = this.auth.userId();
          this.isFollowing.set(
            isFollowing ?? (!!me && (user.followers ?? []).some((f) => (typeof f === 'string' ? f : f._id) === me)),
          );
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(apiErrorMessage(err, 'This profile could not be loaded.'));
          this.loading.set(false);
        },
      }),
    );
    this.loadPosts();
  }

  protected loadPosts() {
    this.page = 1;
    this.postsLoading.set(true);
    this.postsError.set(null);
    this.subs.add(
      this.postsApi.getUserPosts(this.targetId(), 1).subscribe({
        next: (res) => {
          this.posts.set(res.items);
          this.postsMore.set(res.hasMore);
          this.postsTotal.set(res.total);
          this.postsLoading.set(false);
        },
        error: (err) => {
          this.postsError.set(apiErrorMessage(err));
          this.postsLoading.set(false);
        },
      }),
    );
  }

  protected loadMore() {
    if (this.postsLoadingMore() || !this.postsMore()) return;
    this.postsLoadingMore.set(true);
    this.postsApi.getUserPosts(this.targetId(), this.page + 1).subscribe({
      next: (res) => {
        this.page = res.page;
        const seen = new Set(this.posts().map((p) => p._id));
        this.posts.update((l) => [...l, ...res.items.filter((p) => !seen.has(p._id))]);
        this.postsMore.set(res.hasMore);
        this.postsLoadingMore.set(false);
      },
      error: () => { this.postsMore.set(false); this.postsLoadingMore.set(false); },
    });
  }

  protected onRemoved(id: string) {
    this.posts.update((l) => l.filter((p) => p._id !== id));
    this.postsTotal.update((n) => Math.max(0, n - 1));
  }

  protected toggleFollow() {
    const was = this.isFollowing();
    this.followBusy.set(true);
    this.users.toggleFollow(this.targetId()).subscribe({
      next: () => {
        this.isFollowing.set(!was);
        this.followersCount.update((n) => Math.max(0, n + (was ? -1 : 1)));
        this.followBusy.set(false);
        this.toast.success(was ? 'Unfollowed.' : `You're now following ${this.user()?.name ?? 'this user'}.`);
      },
      error: (err) => {
        this.followBusy.set(false);
        this.toast.error(apiErrorMessage(err, 'Could not update follow status.'));
      },
    });
  }

  protected onPhoto(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return this.toast.error('Please choose an image file.');
    if (file.size > 5 * 1024 * 1024) return this.toast.error('Image must be smaller than 5 MB.');
    this.uploading.set(true);
    this.users.uploadPhoto(file).subscribe({
      next: () => {
        this.auth.refreshProfile().subscribe({
          next: (u) => { this.user.set(u); this.uploading.set(false); this.toast.success('Profile photo updated.'); },
          error: () => { this.uploading.set(false); this.toast.success('Profile photo updated.'); },
        });
      },
      error: (err) => {
        this.uploading.set(false);
        this.toast.error(apiErrorMessage(err, 'Could not upload the photo.'));
      },
    });
  }

  /** Own profile requested before the user id is known: fetch it first. */
  private waitForMe() {
    if (!this.auth.isLoggedIn()) return;
    this.loading.set(true);
    this.auth.refreshProfile().subscribe({
      error: (err) => { this.error.set(apiErrorMessage(err)); this.loading.set(false); },
    });
  }
}
