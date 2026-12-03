// Turns failures into something a person on a dock can act on. Messages from our own server are
// already written for people, so they pass straight through; everything else gets a safe default.
import { ApiError } from './api';

export function friendlyError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'sign_in_required') return 'Please sign in and try again.';
    if (err.code === 'rate_limited') return 'Too many attempts. Wait a few minutes and try again.';
    if (err.code === 'server_error') return 'Something went wrong on our side. Please try again.';
    return err.message;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'You appear to be offline. Check your signal and try again.';
  return 'Something went wrong. Please try again.';
}
