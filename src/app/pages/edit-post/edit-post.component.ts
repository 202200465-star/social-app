import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { Location } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Post } from '../../core/models/post.models';
import { AuthService } from '../../core/services/auth.service';
import { PostsService } from '../../core/services/posts.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { IconComponent } from '../../shared/components/icon.component';
import { PostFormComponent } from '../../shared/components/post-form.component';

@Component({
  selector: 'app-edit-post',
  imports: [PostFormComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-narrow">
      <div class="page-head">
        <button type="button" class="icon-btn" (click)="location.back()" aria-label="Go back"><app-icon name="arrow-left" /></button>
        <div><h1>Edit post</h1><p class="muted small">Update the text or replace / remove the photo.</p></div>
      </div>

      @if (loading()) {
        <div class="card center-pad"><span class="spinner"></span></div>
      } @else if (error()) {
        <div class="card state">
          <div class="state-icon error"><app-icon name="alert" [size]="26" /></div>
          <h3>Can't edit this post</h3>
          <p class="muted">{{ error() }}</p>
          <a routerLink="/" class="btn btn-primary">Back to feed</a>
        </div>
      } @else if (post(); as p) {
        <app-post-form [post]="p" (saved)="done()" (cancelled)="location.back()" />
      }
    </div>
  `,
})
export class EditPostComponent implements OnInit {
  readonly id = input.required<string>();
  protected location = inject(Location);
  private router = inject(Router);
  private posts = inject(PostsService);
  private auth = inject(AuthService);

  protected post = signal<Post | null>(null);
  protected loading = signal(true);
  protected error = signal<string | null>(null);

  ngOnInit() {
    this.posts.getById(this.id()).subscribe({
      next: (p) => {
        if (p.user._id !== this.auth.userId()) this.error.set('You can only edit your own posts.');
        else this.post.set(p);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err, 'This post could not be loaded.'));
        this.loading.set(false);
      },
    });
  }

  protected done() {
    this.router.navigate(['/posts', this.id()]);
  }
}
