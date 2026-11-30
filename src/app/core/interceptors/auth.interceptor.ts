import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../api.config';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Endpoints where a 401 means "wrong credentials", not "session expired". */
const CREDENTIAL_ENDPOINTS = /\/users\/(signin|signup|change-password)$/;

/**
 * Attaches `Authorization: Bearer <token>` to API calls and logs the user out
 * when the server rejects the token (expired or invalid).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  const isApi = req.url.startsWith(API_URL);
  const isCredentialCall = CREDENTIAL_ENDPOINTS.test(req.url.split('?')[0]);
  const token = auth.token();

  if (isApi && token && !/\/users\/(signin|signup)$/.test(req.url)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && isApi && !isCredentialCall && auth.isLoggedIn()) {
        auth.logout();
        toast.info('Your session has expired. Please sign in again.');
      }
      return throwError(() => err);
    }),
  );
};
