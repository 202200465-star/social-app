import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, PAGE_SIZE } from '../api.config';
import { ApiResponse, Page } from '../models/api.models';
import { Post } from '../models/post.models';
import { listFrom, toPage, toPost } from '../utils/normalize';

export type FeedFilter = 'all' | 'following';

@Injectable({ providedIn: 'root' })
export class PostsService {
  private http = inject(HttpClient);

  /** GET /posts — public listing, newest first. */
  getAll(page = 1, limit = PAGE_SIZE): Observable<Page<Post>> {
    return this.getPage(`${API_URL}/posts`, new HttpParams().set('page', page).set('limit', limit), page);
  }

  /** GET /posts/feed?only=following — timeline of followed users. */
  getFollowingFeed(page = 1, limit = PAGE_SIZE): Observable<Page<Post>> {
    const params = new HttpParams().set('only', 'following').set('page', page).set('limit', limit);
    return this.getPage(`${API_URL}/posts/feed`, params, page);
  }

  /** GET /users/:userId/posts */
  getUserPosts(userId: string, page = 1, limit = PAGE_SIZE): Observable<Page<Post>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.getPage(`${API_URL}/users/${userId}/posts`, params, page);
  }

  /** GET /posts/:postId */
  getById(postId: string): Observable<Post> {
    return this.http
      .get<ApiResponse<{ post?: unknown }>>(`${API_URL}/posts/${postId}`)
      .pipe(map((res) => toPost(res.data?.post ?? res.data)));
  }

  /** POST /posts — multipart/form-data with `body` and optional `image`. */
  create(input: { body: string; image?: File | null }): Observable<Post | null> {
    const fd = new FormData();
    if (input.body.trim()) fd.append('body', input.body.trim());
    if (input.image) fd.append('image', input.image);
    return this.http
      .post<ApiResponse<{ post?: unknown }>>(`${API_URL}/posts`, fd)
      .pipe(map((res) => (res.data?.post ? toPost(res.data.post) : null)));
  }

  /** PUT /posts/:postId — multipart/form-data; can replace or remove the image. */
  update(postId: string, input: { body: string; image?: File | null; removeImage?: boolean }): Observable<Post | null> {
    const fd = new FormData();
    fd.append('body', input.body.trim());
    if (input.image) fd.append('image', input.image);
    else if (input.removeImage) fd.append('removeImage', 'true');
    return this.http
      .put<ApiResponse<{ post?: unknown }>>(`${API_URL}/posts/${postId}`, fd)
      .pipe(map((res) => (res.data?.post ? toPost(res.data.post) : null)));
  }

  /** DELETE /posts/:postId */
  delete(postId: string): Observable<void> {
    return this.http.delete<ApiResponse<unknown>>(`${API_URL}/posts/${postId}`).pipe(map(() => undefined));
  }

  /** PUT /posts/:postId/like — toggles the current user's like. */
  toggleLike(postId: string): Observable<unknown> {
    return this.http.put<ApiResponse<unknown>>(`${API_URL}/posts/${postId}/like`, {});
  }

  private getPage(url: string, params: HttpParams, page: number): Observable<Page<Post>> {
    return this.http
      .get<ApiResponse<unknown>>(url, { params })
      .pipe(map((res) => toPage(res, listFrom(res.data, 'posts').map(toPost), page)));
  }
}
