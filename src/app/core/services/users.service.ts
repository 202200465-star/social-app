import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../api.config';
import { ApiResponse } from '../models/api.models';
import { User } from '../models/user.models';
import { toUser } from '../utils/normalize';

export interface UserProfileResult {
  user: User;
  isFollowing?: boolean;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private http = inject(HttpClient);

  /** GET /users/:userId/profile */
  getProfile(userId: string): Observable<UserProfileResult> {
    return this.http.get<ApiResponse<Record<string, unknown>>>(`${API_URL}/users/${userId}/profile`).pipe(
      map((res) => {
        const d = res.data ?? {};
        return {
          user: toUser(d['user'] ?? d['profile'] ?? d),
          isFollowing: typeof d['isFollowing'] === 'boolean' ? (d['isFollowing'] as boolean) : undefined,
        };
      }),
    );
  }

  /** PUT /users/:userId/follow — toggles following. */
  toggleFollow(userId: string): Observable<unknown> {
    return this.http.put<ApiResponse<unknown>>(`${API_URL}/users/${userId}/follow`, {});
  }

  /** PUT /users/upload-photo — multipart/form-data field `photo`. */
  uploadPhoto(file: File): Observable<unknown> {
    const fd = new FormData();
    fd.append('photo', file);
    return this.http.put<ApiResponse<unknown>>(`${API_URL}/users/upload-photo`, fd);
  }
}
