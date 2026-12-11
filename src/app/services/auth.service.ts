import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, ReplaySubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { BrowserStorage, LOCAL_STORAGE, SESSION_STORAGE } from './browser-storage.service';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  employeeId?: string;
  company?: any;
  createdAt?: Date;
  lastLogin?: Date;
  isActive?: boolean;
  mustChangePassword?: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  jobTitle: string;
  department: string;
  employeeId?: string;
  company: {
    name: string;
    email: string;
    phone: string;
    address: string;
    industry: string;
    size: string;
    website?: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

const KEYS = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
  currentUser: 'currentUser',
  rememberMe: 'rememberMe',
} as const;

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly API_URL = environment.apiUrl || 'http://localhost:3000';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private authReadySubject = new ReplaySubject<boolean>(1);
  public authReady$ = this.authReadySubject.asObservable();

  private readonly platformId = inject(PLATFORM_ID);
  private readonly localStore = inject(LOCAL_STORAGE);
  private readonly sessionStore = inject(SESSION_STORAGE);

  constructor(private http: HttpClient) {
    this.loadStoredUser();
  }

  register(registerData: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/auth/register`, registerData)
      .pipe(tap(response => this.handleAuthSuccess(response, true)));
  }

  login(loginData: LoginRequest, rememberMe = false): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/auth/login`, loginData)
      .pipe(tap(response => this.handleAuthSuccess(response, rememberMe)));
  }

  logout(): void {
    this.localStore.removeItem(KEYS.accessToken);
    this.localStore.removeItem(KEYS.refreshToken);
    this.localStore.removeItem(KEYS.currentUser);
    this.localStore.removeItem(KEYS.rememberMe);
    this.sessionStore.removeItem(KEYS.accessToken);
    this.sessionStore.removeItem(KEYS.refreshToken);
    this.sessionStore.removeItem(KEYS.currentUser);
    this.currentUserSubject.next(null);
  }

  changePassword(newPassword: string): Observable<any> {
    return this.http.post(`${this.API_URL}/auth/change-password`, { newPassword }).pipe(
      tap(() => {
        const user = this.currentUserSubject.value;
        if (user) {
          const updated = { ...user, mustChangePassword: false };
          this.storage.setItem(KEYS.currentUser, JSON.stringify(updated));
          this.currentUserSubject.next(updated);
        }
      })
    );
  }

  refreshToken(): Observable<{ accessToken: string; refreshToken: string }> {
    const refreshToken = this.storage.getItem(KEYS.refreshToken);
    return this.http.post<{ accessToken: string; refreshToken: string }>(
      `${this.API_URL}/auth/refresh`,
      { refreshToken }
    ).pipe(
      tap(response => {
        this.storage.setItem(KEYS.accessToken, response.accessToken);
        this.storage.setItem(KEYS.refreshToken, response.refreshToken);
      })
    );
  }

  getAccessToken(): string | null {
    return this.storage.getItem(KEYS.accessToken);
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken() && !!this.currentUserSubject.value;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Returns the storage being used for the current session.
  // On the server, both return the no-op storage, so reads return null and writes are discarded.
  get storage(): BrowserStorage {
    return this.localStore.getItem(KEYS.rememberMe) === '1' ? this.localStore : this.sessionStore;
  }

  private handleAuthSuccess(response: AuthResponse, rememberMe: boolean): void {
    // Always write rememberMe flag to localStorage so we can find it on next load
    if (rememberMe) {
      this.localStore.setItem(KEYS.rememberMe, '1');
    } else {
      this.localStore.removeItem(KEYS.rememberMe);
    }

    const store = rememberMe ? this.localStore : this.sessionStore;
    store.setItem(KEYS.accessToken, response.accessToken);
    store.setItem(KEYS.refreshToken, response.refreshToken);
    store.setItem(KEYS.currentUser, JSON.stringify(response.user));
    this.currentUserSubject.next(response.user);
  }

  private loadStoredUser(): void {
    // On the server there is no storage — emit authReady immediately with no user.
    if (!isPlatformBrowser(this.platformId)) {
      this.authReadySubject.next(true);
      return;
    }

    // Determine which storage to use based on rememberMe flag
    const store = this.storage;
    const storedUser = store.getItem(KEYS.currentUser);
    const accessToken = store.getItem(KEYS.accessToken);

    if (storedUser && accessToken) {
      try {
        const user = JSON.parse(storedUser);
        this.currentUserSubject.next(user);
      } catch {
        this.logout();
      }
    }
    this.authReadySubject.next(true);
  }
}
