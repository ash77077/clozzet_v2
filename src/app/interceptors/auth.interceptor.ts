import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ShopAuthService } from '../shop/services/shop-auth.service';
import { Router } from '@angular/router';

// Public endpoints that never need a staff auth header
const PUBLIC_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/products',
  '/quotes/contact',
  '/assets/',
];

// Shop customer endpoints — use shop JWT, not staff JWT
function isShopCustomerEndpoint(url: string): boolean {
  return url.includes('/shop/me') || url.includes('/shop/auth/refresh');
}

function isPublic(url: string): boolean {
  if (url.includes('/shop-admin/') || url.includes('/admin/')) return false;
  return PUBLIC_ENDPOINTS.some(e => url.includes(e));
}

function addToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

export const AuthInterceptor: HttpInterceptorFn = (
  request: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const authService = inject(AuthService);
  const shopAuthService = inject(ShopAuthService);
  const router = inject(Router);

  // Shop customer routes: attach shop JWT and handle refresh separately
  if (isShopCustomerEndpoint(request.url)) {
    const shopToken = shopAuthService.getAccessToken();
    const authed = shopToken ? addToken(request, shopToken) : request;
    return next(authed).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401) return throwError(() => error);
        return shopAuthService.refreshToken().pipe(
          switchMap(res => next(addToken(request, res.accessToken))),
          catchError(refreshError => {
            shopAuthService.logout();
            return throwError(() => refreshError);
          }),
        );
      }),
    );
  }

  if (isPublic(request.url)) {
    return next(request);
  }

  const token = authService.getAccessToken();
  const authedRequest = token ? addToken(request, token) : request;

  return next(authedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || isPublic(request.url)) {
        return throwError(() => error);
      }

      return authService.refreshToken().pipe(
        switchMap(tokens => next(addToken(request, tokens.accessToken))),
        catchError(refreshError => {
          authService.logout();
          router.navigate(['/login']);
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
