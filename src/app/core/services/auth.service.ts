import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UpdateProfileRequest,
  User,
} from '../../shared/models/user.model';

const TOKEN_KEY = 'ventadia_token';
const USER_KEY = 'ventadia_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = environment.apiUrl;

  /**
   * Usuario actual como signal compartido: el header lo lee y se
   * actualiza solo cuando cambia el perfil, sin recargar la página.
   */
  readonly currentUser = signal<User | null>(this.getUser());

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((res) => this.saveSession(res.accessToken, res.user)),
    );
  }

  register(payload: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/auth/register`, payload);
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/auth/me`);
  }

  /** PATCH /users/me: actualiza el nombre propio y refresca el header. */
  updateProfile(payload: UpdateProfileRequest): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/users/me`, payload)
      .pipe(tap((user) => this.setUser(user)));
  }

  /** POST /auth/change-password: la sesión (JWT actual) se mantiene. */
  changePassword(
    payload: ChangePasswordRequest,
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/auth/change-password`,
      payload,
    );
  }

  /** Actualiza el usuario guardado y el signal del header. */
  setUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUser.set(user);
  }

  /** Cierra sesión: intenta avisar al backend, pero limpia la sesión
   *  aunque el backend no responda (p. ej. backend caído). */
  logout(): void {
    this.http
      .post(`${this.apiUrl}/auth/logout`, {})
      .pipe(catchError(() => of(null)))
      .subscribe(() => this.clearSessionAndGoLogin());
    // Si el backend no responde, el subscribe del catchError igual se ejecuta
    // y limpia la sesión. Como respaldo, limpiar también si no hay token.
    if (!this.getToken()) this.clearSessionAndGoLogin();
  }

  /** Limpieza local sin llamada HTTP. La usa el interceptor ante un 401. */
  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
  }

  clearSessionAndGoLogin(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  isOwner(): boolean {
    return this.getUser()?.role === 'OWNER';
  }

  private saveSession(token: string, user: User): void {
    localStorage.setItem(TOKEN_KEY, token);
    this.setUser(user);
  }
}
