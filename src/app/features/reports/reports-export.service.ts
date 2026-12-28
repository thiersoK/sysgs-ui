import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ReportsExportService {
  private http = inject(HttpClient);
  
  // 🎯 Correction : On extrait l'URL de base propre (en retirant /api/v1 si présent dans environment.apiUrl, 
  // ou en pointant directement sur la racine du serveur si environment.apiUrl contient déjà /api/v1).
  private getBaseUrl(): string {
    const api = environment.apiUrl || '';
    // Si environment.apiUrl se termine par /api/v1, on le nettoie pour éviter les doublons
    return api.endsWith('/api/v1') ? api.substring(0, api.length - 7) : api;
  }

  private apiUrl = `${this.getBaseUrl()}/api/v1/reports`;

  exportVentesPdf(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/ventes/pdf`, {
      responseType: 'blob'
    });
  }

  exportVentesExcel(startDate?: string, endDate?: string): Observable<Blob> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);

    return this.http.get(`${this.apiUrl}/ventes/excel`, {
      params,
      responseType: 'blob'
    });
  }

  exportRecouvrementExcel(siteId?: string): Observable<Blob> {
    let params = new HttpParams();
    if (siteId) params = params.set('siteId', siteId);

    return this.http.get(`${this.apiUrl}/recouvrement/excel`, {
      params,
      responseType: 'blob'
    });
  }

  exportPatrimoineExcel(siteId?: string): Observable<Blob> {
    let params = new HttpParams();
    if (siteId) params = params.set('siteId', siteId);

    return this.http.get(`${this.apiUrl}/patrimoine/excel`, {
      params,
      responseType: 'blob'
    });
  }
}