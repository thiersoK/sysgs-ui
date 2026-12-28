import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SiteVenteStatResponse {
  siteName: string;
  nombreParcellesVendues: number;
  valeurTotaleVentes: number;
}

export interface DashboardKpiResponse {
  caEngage: number;
  caEncaisse: number;
  tauxRecouvrementGlobal: number;
  contratsActifs: number;
  soldeRestantDu: number;
  totalSouscripteurs: number;
  totalSites: number;
  parcellesVendues: number;
  parcellesReservees: number;
  parcellesSousCompromis: number;
  parcellesLitigieuses: number;
  parcellesDisponibles: number;
  totalParcelles: number;
  ventesParSite?: SiteVenteStatResponse[];
  [key: string]: any;
}

export interface ApiResponseMapStringObject {
  data?: DashboardKpiResponse;
  message?: string;
  status?: number;
  timestamp?: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  
  // 🎯 Correction : Utilisation exclusive de environment.apiUrl
  private apiUrl = `${environment.apiUrl}/dashboard`;

  getDashboardData(): Observable<ApiResponseMapStringObject> {
    return this.http.get<ApiResponseMapStringObject>(this.apiUrl);
  }

  refreshDashboardView(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/refresh-view`, {});
  }
}