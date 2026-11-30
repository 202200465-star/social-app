import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, PAGE_SIZE } from '../api.config';
import { ApiResponse, Page } from '../models/api.models';
import { Comment } from '../models/post.models';
import { listFrom, toComment, toPage } from '../utils/normalize';

@Injectable({ providedIn: 'root' })
export class CommentsService {
  private http = inject(HttpClient);

  /** GET /posts/:postId/comments?page=&limit= */
  list(postId: string, page = 1, limit = PAGE_SIZE): Observable<Page<Comment>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http
      .get<ApiResponse<unknown>>(`${API_URL}/posts/${postId}/comments`, { params })
      .pipe(map((res) => toPage(res, listFrom(res.data, 'comments').map(toComment), page)));
  }

  /** POST /posts/:postId/comments — multipart/form-data: `content` and optional `image`. */
  create(postId: string, content: string, image?: File | null): Observable<Comment | null> {
    return this.http
      .post<ApiResponse<{ comment?: unknown }>>(`${API_URL}/posts/${postId}/comments`, this.form(content, image))
      .pipe(map((res) => (res.data?.comment ? toComment(res.data.comment) : null)));
  }

  /** PUT /posts/:postId/comments/:commentId — owner only. */
  update(postId: string, commentId: string, content: string): Observable<Comment | null> {
    return this.http
      .put<ApiResponse<{ comment?: unknown }>>(`${API_URL}/posts/${postId}/comments/${commentId}`, this.form(content))
      .pipe(map((res) => (res.data?.comment ? toComment(res.data.comment) : null)));
  }

  /** DELETE /posts/:postId/comments/:commentId — comment owner or post owner. */
  delete(postId: string, commentId: string): Observable<void> {
    return this.http
      .delete<ApiResponse<unknown>>(`${API_URL}/posts/${postId}/comments/${commentId}`)
      .pipe(map(() => undefined));
  }

  private form(content: string, image?: File | null): FormData {
    const fd = new FormData();
    fd.append('content', content.trim());
    if (image) fd.append('image', image);
    return fd;
  }
}
