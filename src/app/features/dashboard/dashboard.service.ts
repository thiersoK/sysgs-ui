import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildApiV1Endpoint } from '../../core/utils/api-url.util';
import { ApiResponseVoid } from '../../api-services/models';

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
  [key: string]: unknown;
}

export interface ApiResponseMapStringObject {
  data?: DashboardKpiResponse;
  message?: string;
  status?: number;
  timestamp?: string;
  [key: string]: unknown;
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';
  private readonly apiUrl = buildApiV1Endpoint('dashboard', this.apiBaseUrl);

  getDashboardData(): Observable<ApiResponseMapStringObject> {
    return this.http.get<ApiResponseMapStringObject>(this.apiUrl);
  }

  refreshDashboardView(): Observable<ApiResponseVoid> {
    return this.http.post<ApiResponseVoid>(`${this.apiUrl}/refresh-view`, {});
  }
}