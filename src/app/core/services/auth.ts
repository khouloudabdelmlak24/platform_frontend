import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest } from '../models/user.model';

// Réponse du backend : le jeton d'accès et le jeton de renouvellement
export type TokenPair = AuthResponse & { refreshToken?: string };

@Injectable({
  providedIn: 'root'
})
export class Auth {
  private apiUrl = 'http://localhost:8082/api/auth';

  // Un seul renouvellement à la fois : plusieurs requêtes qui échouent en même temps partagent le même
  private refreshInFlight$: Observable<TokenPair> | null = null;

  constructor(private http: HttpClient) {}

  login(request: LoginRequest): Observable<TokenPair> {
    return this.http.post<TokenPair>(`${this.apiUrl}/login`, request).pipe(
      tap(response => this.saveTokens(response))
    );
  }

  register(request: RegisterRequest): Observable<TokenPair> {
    return this.http.post<TokenPair>(`${this.apiUrl}/register`, request).pipe(
      tap(response => this.saveTokens(response))
    );
  }

  refresh(): Observable<TokenPair> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('Aucun jeton de renouvellement'));
    }

    this.refreshInFlight$ = this.http.post<TokenPair>(`${this.apiUrl}/refresh`, { refreshToken }).pipe(
      tap(response => this.saveTokens(response)),
      finalize(() => { this.refreshInFlight$ = null; }),
      shareReplay(1)
    );

    return this.refreshInFlight$;
  }

  logout(): void {
    const refreshToken = this.getRefreshToken();
    this.clearSession();

    // On prévient le serveur pour qu'il annule le jeton, sans bloquer la déconnexion
    if (refreshToken) {
      this.http.post(`${this.apiUrl}/logout`, { refreshToken }).subscribe({ error: () => {} });
    }
  }

  clearSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getRole(): string | null {
    const token = this.getToken();
    if (!token) return null;

    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role ?? null;
  }

  private saveTokens(response: TokenPair): void {
    localStorage.setItem('token', response.token);
    if (response.refreshToken) {
      localStorage.setItem('refreshToken', response.refreshToken);
    }
  }
}