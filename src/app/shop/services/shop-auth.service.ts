import { Injectable, PLATFORM_ID, inject, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_BASE_URL } from '../../tokens/api-base-url.token';

export interface ShopCustomer {
  _id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  addresses?: ShopAddress[];
  marketingOptIn?: boolean;
}

export interface ShopAddress {
  _id?: string;
  region?: string;
  city?: string;
  street?: string;
  isDefault: boolean;
}

export interface ShopAuthResponse {
  accessToken: string;
  refreshToken: string;
  customer: ShopCustomer;
}

export interface ShopOrderSummary {
  _id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  lines: { productName: { hy: string; en?: string; ru?: string }; quantity: number }[];
}

const ACCESS_KEY = 'shop_access_token';
const REFRESH_KEY = 'shop_refresh_token';
const CUSTOMER_KEY = 'shop_customer';

// Module-level signals so the account state is shared across the app
// without a singleton service being required at every injection site.
export const shopCustomer = signal<ShopCustomer | null>(null);
export const shopAccessToken = signal<string | null>(null);
export const isShopLoggedIn = computed(() => shopCustomer() !== null);

@Injectable({ providedIn: 'root' })
export class ShopAuthService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);
  private readonly platformId = inject(PLATFORM_ID);

  get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  loadFromStorage(): void {
    if (!this.isBrowser) return;
    try {
      const token = localStorage.getItem(ACCESS_KEY);
      const raw = localStorage.getItem(CUSTOMER_KEY);
      if (token && raw) {
        shopAccessToken.set(token);
        shopCustomer.set(JSON.parse(raw));
      }
    } catch {}
  }

  getAccessToken(): string | null {
    return this.isBrowser ? localStorage.getItem(ACCESS_KEY) : null;
  }

  private persist(res: ShopAuthResponse): void {
    if (!this.isBrowser) return;
    localStorage.setItem(ACCESS_KEY, res.accessToken);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify(res.customer));
    shopAccessToken.set(res.accessToken);
    shopCustomer.set(res.customer);
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(CUSTOMER_KEY);
    }
    shopAccessToken.set(null);
    shopCustomer.set(null);
  }

  requestEmailCode(email: string, lang = 'en'): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.base}/shop/auth/login/email/request-code`,
      { email, lang },
    );
  }

  verifyEmailCode(email: string, code: string): Observable<ShopAuthResponse> {
    return this.http.post<ShopAuthResponse>(
      `${this.base}/shop/auth/login/email/verify`,
      { email, code },
    ).pipe(tap(res => this.persist(res)));
  }

  googleLogin(idToken: string): Observable<ShopAuthResponse> {
    return this.http.post<ShopAuthResponse>(
      `${this.base}/shop/auth/login/google`,
      { idToken },
    ).pipe(tap(res => this.persist(res)));
  }

  appleLogin(identityToken: string, firstName?: string, lastName?: string): Observable<ShopAuthResponse> {
    return this.http.post<ShopAuthResponse>(
      `${this.base}/shop/auth/login/apple`,
      { identityToken, firstName, lastName },
    ).pipe(tap(res => this.persist(res)));
  }

  refreshToken(): Observable<ShopAuthResponse> {
    const refreshToken = this.isBrowser ? localStorage.getItem(REFRESH_KEY) : null;
    if (!refreshToken) return throwError(() => new Error('No refresh token'));
    return this.http.post<ShopAuthResponse>(
      `${this.base}/shop/auth/refresh`,
      { refreshToken },
    ).pipe(tap(res => this.persist(res)));
  }

  getProfile(): Observable<ShopCustomer> {
    return this.http.get<ShopCustomer>(`${this.base}/shop/me`).pipe(
      tap(c => {
        shopCustomer.set(c);
        if (this.isBrowser) localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
      }),
    );
  }

  updateProfile(dto: Partial<ShopCustomer>): Observable<ShopCustomer> {
    return this.http.patch<ShopCustomer>(`${this.base}/shop/me`, dto).pipe(
      tap(c => {
        shopCustomer.set(c);
        if (this.isBrowser) localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
      }),
    );
  }

  getOrders(): Observable<ShopOrderSummary[]> {
    return this.http.get<ShopOrderSummary[]>(`${this.base}/shop/me/orders`);
  }

  addAddress(addr: Omit<ShopAddress, '_id'>): Observable<ShopCustomer> {
    return this.http.post<ShopCustomer>(`${this.base}/shop/me/addresses`, addr).pipe(
      tap(c => shopCustomer.set(c)),
    );
  }

  updateAddress(id: string, patch: Partial<ShopAddress>): Observable<ShopCustomer> {
    return this.http.patch<ShopCustomer>(`${this.base}/shop/me/addresses/${id}`, patch).pipe(
      tap(c => shopCustomer.set(c)),
    );
  }

  removeAddress(id: string): Observable<ShopCustomer> {
    return this.http.delete<ShopCustomer>(`${this.base}/shop/me/addresses/${id}`).pipe(
      tap(c => shopCustomer.set(c)),
    );
  }
}
