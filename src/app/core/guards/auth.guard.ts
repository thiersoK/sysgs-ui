// import { inject } from '@angular/core';
// import { CanActivateFn, Router } from '@angular/router';
// import { AuthService } from '../services/auth.service';

// export const authGuard: CanActivateFn = (route, state) => {
//   const authService = inject(AuthService);
//   const router = inject(Router);

//   if (authService.getToken()) {
//     return true;
//   }

//   router.navigate(['/auth/login'], { queryParams: { returnUrl: state.url } });
//   return false;
// };

import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Si l'utilisateur est authentifié (via le token ou un signal d'état)
  if (authService.getToken()) {
    return true;
  }

  // Redirection propre via un UrlTree (recommandé par Angular)
  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url }
  });
};