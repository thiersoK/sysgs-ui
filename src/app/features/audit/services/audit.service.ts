// import { Injectable, inject } from '@angular/core';
// import { HttpClient, HttpParams } from '@angular/common/http';
// import { Observable } from 'rxjs';
// import { environment } from '../../../../environments/environment';
// import { ApiResponsePageAuditTrail } from '../models/audit.model';

// @Injectable({
//   providedIn: 'root'
// })
// export class AuditService {
//   private http = inject(HttpClient);

//   private getBaseUrl(): string {
//     const api = environment.apiUrl || '';
//     return api.endsWith('/api/v1') ? api.substring(0, api.length - 7) : api;
//   }

//   private readonly apiUrl = `${this.getBaseUrl()}/api/v1/audit-trail`;

//   /**
//    * Récupère le journal d'audit paginé selon la spécification OpenAPI /api/v1/audit-trail
//    */
//   getAuditLogs(
//     username?: string,
//     entite?: string,
//     page: number = 0,
//     size: number = 10,
//     sortField: string = 'dateAction',
//     sortDir: string = 'desc'
//   ): Observable<ApiResponsePageAuditTrail> {
//     let params = new HttpParams()
//       .set('page', page.toString())
//       .set('size', size.toString())
//       .set('sort', `${sortField},${sortDir}`);

//     if (username && username.trim()) {
//       params = params.set('username', username.trim());
//     }
//     if (entite && entite.trim()) {
//       params = params.set('entite', entite.trim());
//     }

//     return this.http.get<ApiResponsePageAuditTrail>(this.apiUrl, { params });
//   }
// }

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponsePageAuditTrail } from '../models/audit.model';

@Injectable({
  providedIn: 'root'
})
export class AuditService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${this.resolveApiV1BaseUrl()}/audit-trail`;

  private resolveApiV1BaseUrl(): string {
    const clean = (environment.apiUrl || '').trim().replace(/\/+$/, '');
    if (!clean) {
      return '/api/v1';
    }
    return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
  }

  /**
   * Récupère le journal d'audit paginé selon la spécification OpenAPI /api/v1/audit-trail
   */
  getAuditLogs(
    username?: string,
    entite?: string,
    page: number = 0,
    size: number = 10,
    sortField: string = 'dateAction',
    sortDir: string = 'desc'
  ): Observable<ApiResponsePageAuditTrail> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size))
      .set('sort', `${sortField},${sortDir}`);

    if (username?.trim()) {
      params = params.set('username', username.trim());
    }
    if (entite?.trim()) {
      params = params.set('entite', entite.trim());
    }

    return this.http.get<ApiResponsePageAuditTrail>(this.apiUrl, { params });
  }
}