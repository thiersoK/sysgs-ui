import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';

import { routes } from './app.routes';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { ApiConfiguration } from './api-services/api-configuration';
import { environment } from '../environments/environment';
import { resolveApiRootUrl } from './core/utils/api-url.util';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withViewTransitions()),
    provideHttpClient(
      withInterceptors([
        jwtInterceptor, // 1. Ajoute le token JWT à la requête
        errorInterceptor // 2. Intercepte les erreurs de la réponse
      ])
    ),
    providePrimeNG({
      theme: {
        preset: Aura
      }
    }),
   provideAppInitializer(() => {
      const apiConfig = inject(ApiConfiguration);
      apiConfig.rootUrl = resolveApiRootUrl(environment.apiUrl);
    }),
  ]
};