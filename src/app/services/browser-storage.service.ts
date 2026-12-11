import { Injectable, InjectionToken, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Minimal Storage interface so the service can return a typed no-op on the server. */
export interface BrowserStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

/** No-op storage used on the server where localStorage / sessionStorage are unavailable. */
const noopStorage: BrowserStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
};

@Injectable({ providedIn: 'root' })
export class BrowserStorageService {
  private readonly isBrowser: boolean;

  constructor() {
    this.isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  }

  /** Returns a localStorage-backed storage, or a no-op on the server. */
  get local(): BrowserStorage {
    return this.isBrowser ? localStorage : noopStorage;
  }

  /** Returns a sessionStorage-backed storage, or a no-op on the server. */
  get session(): BrowserStorage {
    return this.isBrowser ? sessionStorage : noopStorage;
  }
}

/** Injection token that resolves to a localStorage-backed BrowserStorage. */
export const LOCAL_STORAGE = new InjectionToken<BrowserStorage>('LOCAL_STORAGE', {
  providedIn: 'root',
  factory: () => {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    return isBrowser ? localStorage : noopStorage;
  },
});

/** Injection token that resolves to a sessionStorage-backed BrowserStorage. */
export const SESSION_STORAGE = new InjectionToken<BrowserStorage>('SESSION_STORAGE', {
  providedIn: 'root',
  factory: () => {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    return isBrowser ? sessionStorage : noopStorage;
  },
});
