import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Solo OWNER. Se usa en rutas que lo requieran; los botones OWNER
 *  además se ocultan en la UI cuando el rol es SELLER. */
export const ownerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn() && auth.isOwner()) return true;
  return router.createUrlTree(['/dashboard']);
};
