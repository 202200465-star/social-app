import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import { API_URL, TOKEN_KEY, USER_KEY } from '../api.config';
import { ApiResponse } from '../models/api.models';
import { AuthData, ChangePasswordRequest, SigninRequest, SignupRequest, User } from '../models/user.models';
import { toUser } from '../utils/normalize';

/** Reads the `exp` claim of a JWT; returns true when it is in the past. */
function isJwtExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
  } catch {
    return false; // not a decodable JWT: let the server decide
  }
}

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<User | null>(readStoredUser());
  readonly isLoggedIn = computed(() => !!this.token());
  readonly userId = computed(() => this.user()?._id ?? null);

  constructor() {
    const t = this.token();
    if (t && isJwtExpired(t)) this.clearSession();
    // Deferred so the interceptor (which injects this service) isn't resolved mid-construction.
    else if (t) queueMicrotask(() => this.refreshProfile().subscribe({ error: () => undefined }));
  }

  signup(body: SignupRequest): Observable<AuthData> {
    return this.http.post<ApiResponse<AuthData>>(`${API_URL}/users/signup`, body).pipe(
      map((res) => res.data ?? {}),
      tap((data) => { if (data.token) this.setSession(data.token, data.user); }),
    );
  }

  signin(body: SigninRequest): Observable<AuthData> {
    return this.http.post<ApiResponse<AuthData>>(`${API_URL}/users/signin`, body).pipe(
      map((res) => res.data ?? {}),
      tap((data) => {
        if (!data.token) throw new Error('No token returned by the server');
        this.setSession(data.token, data.user);
      }),
    );
  }

  /** Changes the password; the API returns a refreshed token that replaces the old one. */
  changePassword(body: ChangePasswordRequest): Observable<AuthData> {
    return this.http.patch<ApiResponse<AuthData>>(`${API_URL}/users/change-password`, body).pipe(
      map((res) => res.data ?? {}),
      tap((data) => { if (data.token) this.setSession(data.token, data.user ?? this.user() ?? undefined); }),
    );
  }

  /** Loads the authenticated user's profile and caches it. */
  refreshProfile(): Observable<User> {
    return this.http.get<ApiResponse<{ user?: unknown }>>(`${API_URL}/users/profile-data`).pipe(
      map((res) => toUser(res.data?.user ?? res.data)),
      tap((user) => this.setUser(user)),
    );
  }

  setUser(user: User) {
    this.user.set(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  logout(redirect = true) {
    this.clearSession();
    if (redirect) this.router.navigate(['/login']);
  }

  private setSession(token: string, user?: User) {
    this.token.set(token);
    localStorage.setItem(TOKEN_KEY, token);
    if (user) this.setUser(toUser(user));
    else this.refreshProfile().subscribe({ error: () => undefined });
  }

  private clearSession() {
    this.token.set(null);
    this.user.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
