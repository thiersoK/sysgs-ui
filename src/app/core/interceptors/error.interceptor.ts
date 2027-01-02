import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Une erreur inattendue est survenue.';

      if (error.error instanceof ErrorEvent) {
        errorMessage = `Erreur client : ${error.error.message}`;
      } else {
        switch (error.status) {
          case 401: {
            const isAuthEndpoint =
              req.url.includes('/auth/login') || req.url.includes('/auth/refresh');

            if (!isAuthEndpoint) {
              authService.logout();
              void router.navigate(['/auth/login']);
              errorMessage = 'Session expirée ou non autorisée. Veuillez vous reconnecter.';
            } else {
              errorMessage =
                error.error?.message ||
                (req.url.includes('/auth/login')
                  ? 'Identifiants incorrects.'
                  : 'Impossible de renouveler la session.');
            }
            break;
          }
          case 403:
            errorMessage =
              'Accès refusé : vous ne disposez pas des privilèges requis pour cette action.';
            break;
          case 404:
            errorMessage = 'La ressource demandée est introuvable sur le serveur.';
            break;
          case 400:
          case 422:
            errorMessage =
              error.error?.message || 'Données de requête invalides ou non conformes.';
            break;
          case 500:
          default:
            errorMessage =
              error.error?.message ||
              'Erreur interne du serveur. Veuillez réessayer plus tard.';
            break;
        }
      }

      return throwError(() => ({
        status: error.status,
        code: error.error?.code,
        message: errorMessage,
        errors: error.error?.errors,
        originalError: error,
      }));
    })
  );
};