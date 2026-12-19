import { HttpInterceptorFn } from '@angular/common/http';
import { retry, timer } from 'rxjs';

/**
 * Retry transient GET failures exactly once with a 500ms backoff.
 *
 * Only idempotent GETs are retried — POST/PUT/PATCH/DELETE must never be
 * retried transparently because the user may have already submitted
 * something (an order, a payment, a profile update).
 */
export const shopRetryInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET') return next(req);
  return next(req).pipe(
    retry({ count: 1, delay: () => timer(500) }),
  );
};
