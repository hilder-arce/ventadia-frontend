import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Añade `Authorization: Bearer <token>` a cada petición a la API
 * (salvo login, que aún no tiene token). Ante un 401 limpia la
 * sesión y redirige a /login, salvo que la petición fallida sea
 * el propio logout o el login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isAuthCall = req.url.includes('/auth/login') || req.url.includes('/auth/logout');
  const token = auth.getToken();
  const authReq = token && !req.url.includes('/auth/login')
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && !isAuthCall) {
        auth.clearSessionAndGoLogin();
      }
      return throwError(() => err);
    }),
  );
};
