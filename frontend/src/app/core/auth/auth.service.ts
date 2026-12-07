import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Account, AccountType, AuthResponse } from '../models/medremind.models';

const TOKEN_KEY = 'medremind_token';
const ACCOUNT_KEY = 'medremind_account';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly accountSignal = signal<Account | null>(this.readStoredAccount());

  readonly token = this.tokenSignal.asReadonly();
  readonly account = this.accountSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));

  register(payload: { fullName: string; email: string; password: string; accountType: AccountType }) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  login(payload: { email: string; password: string }) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  logout(): void {
    const currentToken = this.tokenSignal();
    if (currentToken) {
      this.http
        .post<void>(`${environment.apiUrl}/auth/logout`, {})
        .pipe(finalize(() => this.clearSessionAndRedirect()))
        .subscribe({ error: () => this.clearSessionAndRedirect() });
    } else {
      this.clearSessionAndRedirect();
    }
  }

  clearSessionAndRedirect(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ACCOUNT_KEY);
    this.tokenSignal.set(null);
    this.accountSignal.set(null);
    this.router.navigate(['/login']);
  }

  private persistSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(res.account));
    this.tokenSignal.set(res.token);
    this.accountSignal.set(res.account);
  }

  private readStoredAccount(): Account | null {
    try {
      const raw = localStorage.getItem(ACCOUNT_KEY);
      return raw ? (JSON.parse(raw) as Account) : null;
    } catch {
      return null;
    }
  }
}
