import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { Post } from '../../core/models/post.models';
import { IconComponent } from '../../shared/components/icon.component';
import { PostFormComponent } from '../../shared/components/post-form.component';

@Component({
  selector: 'app-create-post',
  imports: [PostFormComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-narrow">
      <div class="page-head">
        <button type="button" class="icon-btn" (click)="location.back()" aria-label="Go back"><app-icon name="arrow-left" /></button>
        <div><h1>Create post</h1><p class="muted small">Share text, a photo, or both.</p></div>
      </div>
      <app-post-form (saved)="onSaved($event)" />
    </div>
  `,
})
export class CreatePostComponent {
  protected location = inject(Location);
  private router = inject(Router);

  protected onSaved(post: Post | null) {
    this.router.navigate(post ? ['/posts', post._id] : ['/']);
  }
}
