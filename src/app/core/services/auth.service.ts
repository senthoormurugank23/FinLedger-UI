import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { AuthResponse, LoginRequest, RegisterTenantRequest } from '../models/auth.models';

const STORAGE_KEY = 'finledger_auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly _currentUser = signal<AuthResponse | null>(this.loadStoredUser());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  readonly currency = computed(() => this._currentUser()?.currency ?? 'INR');

  // Register a new company tenant and store returned JWT session
  registerTenant(payload: RegisterTenantRequest): Observable<ApiResult<AuthResponse>> {
    return this.http
      .post<ApiResult<AuthResponse>>(`${environment.apiUrl}/auth/register-tenant`, payload)
      .pipe(tap((res) => res.isSuccess && res.value && this.setSession(res.value)));
  }

  // Authenticate user credentials and store returned JWT session
  login(payload: LoginRequest): Observable<ApiResult<AuthResponse>> {
    return this.http
      .post<ApiResult<AuthResponse>>(`${environment.apiUrl}/auth/login`, payload)
      .pipe(tap((res) => res.isSuccess && res.value && this.setSession(res.value)));
  }

  // Check whether current user's role grants a specific control on a page
  hasControl(pageCode: string, controlCode: string): boolean {
    const page = this._currentUser()?.pages.find((p) => p.code === pageCode);
    return page?.controls.includes(controlCode) ?? false;
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this._currentUser.set(null);
    this.router.navigate(['/login']);
  }

  private setSession(res: AuthResponse): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(res));
    this._currentUser.set(res);
  }

  private loadStoredUser(): AuthResponse | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthResponse;
    } catch {
      return null;
    }
  }
}
