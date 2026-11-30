import { HttpErrorResponse } from '@angular/common/http';

/** Turns any HTTP error into a human-readable message using the API's error envelope. */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'Cannot reach the server. Check your internet connection.';

  const body = err.error as { message?: unknown; errors?: unknown; error?: unknown } | null;
  if (body && typeof body === 'object') {
    const errors = body.errors;
    if (Array.isArray(errors) && errors.length) {
      return errors
        .map((e) => (typeof e === 'string' ? e : ((e as { message?: string })?.message ?? '')))
        .filter(Boolean)
        .join(' • ');
    }
    if (typeof errors === 'string' && errors) return errors;
    if (errors && typeof errors === 'object') {
      const vals = Object.values(errors).flat().filter((v) => typeof v === 'string');
      if (vals.length) return vals.join(' • ');
    }
    if (typeof body.message === 'string' && body.message) return body.message;
    if (typeof body.error === 'string' && body.error) return body.error;
  }
  if (typeof err.error === 'string' && err.error.length < 200) return err.error;
  if (err.status === 404) return 'Not found.';
  if (err.status >= 500) return 'The server had a problem. Please try again shortly.';
  return fallback;
}
