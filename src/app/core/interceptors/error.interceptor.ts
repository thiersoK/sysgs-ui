import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
//import { MessageService } from 'primeng/api'; // Service de notification PrimeNG

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  //const messageService = inject(MessageService); // Injection du service PrimeNG

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Une erreur inattendue est survenue.';

      if (error.error instanceof ErrorEvent) {
        // Erreur côté client ou réseau
        errorMessage = `Erreur client : ${error.error.message}`;
      } else {
        // Erreur retournée par le serveur backend Spring Boot
        switch (error.status) {
          case 401:
            // 🎯 Ne pas déconnecter si la requête en erreur est celle du login
            if (!req.url.includes('/auth/login')) {
              authService.logout();
              router.navigate(['/auth/login']);
              errorMessage = 'Session expirée ou non autorisée. Veuillez vous reconnecter.';
            } else {
              errorMessage = error.error?.message || 'Email ou mot de passe incorrect.';
            }
            break;
          case 403:
            errorMessage = "Accès refusé : vous ne disposez pas des privilèges requis pour cette action[cite: 4, 5].";
            break;
          case 404:
            errorMessage = "La ressource demandée est introuvable sur le serveur[cite: 4, 5].";
            break;
          case 400:
          case 422:
            errorMessage = error.error?.message || 'Données de requête invalides ou non conformes.';
            break;
          case 500:
          default:
            errorMessage = error.error?.message || 'Erreur interne du serveur. Veuillez réessayer plus tard.';
            break;
        }
      }

      // Vous pouvez ici brancher un service de notification global (ex: PrimeNG MessageService ou Toast)
      //console.error('[SYS-GS HTTP Error]:', errorMessage, error);
      // Affichage automatique d'un toast d'erreur PrimeNG sur toutes les vues
      // messageService.add({
      //   severity: 'error',
      //   summary: 'Erreur Système',
      //   detail: errorMessage,
      //   life: 5000
      // });


      return throwError(() => ({
        status: error.status,
        message: errorMessage,
        error: error.error
      }));
    })
  );
};