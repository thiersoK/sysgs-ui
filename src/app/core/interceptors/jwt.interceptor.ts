import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  const apiBase = environment.apiUrl.replace(/\/+$/, '');
  const isApiRequest =
    req.url.startsWith('/api/') ||
    (apiBase.length > 0 && req.url.startsWith(apiBase));

  if (token && isApiRequest) {
    return next(
      req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    );
  }

  console.log('[REQ URL]', req.method, req.url);
  console.debug('[SYS-GS REQ]', req.method, req.urlWithParams);

  return next(req);
};