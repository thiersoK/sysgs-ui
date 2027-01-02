import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildApiV1Endpoint } from '../../core/utils/api-url.util';
import { ApiResponse } from '../../core/models/api.models';
import {
  AvenueResponse,
  BlocResponse,
  ConcessionResponse,
  ParcelleResponse,
  ParcelleStatus,
  SiteResponse
} from './patrimoine.service';

@Injectable({
  providedIn: 'root'
})
export class PatrimoineCascadeService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';

  private readonly apiUrl = buildApiV1Endpoint(
    'patrimoine/referentiels',
    this.apiBaseUrl
  );
  private readonly parcellesUrl = buildApiV1Endpoint(
    'parcelles',
    this.apiBaseUrl
  );

  // --- Gestion des Référentiels en Cascade ---
  createSite(data: { code: string; name: string; description?: string }): Observable<ApiResponse<SiteResponse>> {
    return this.http.post<ApiResponse<SiteResponse>>(`${this.apiUrl}/sites`, data);
  }

  createConcession(data: { code: string; name: string; siteId: string }): Observable<ApiResponse<ConcessionResponse>> {
    return this.http.post<ApiResponse<ConcessionResponse>>(`${this.apiUrl}/concessions`, data);
  }

  createBloc(data: { code: string; name: string; concessionId: string }): Observable<ApiResponse<BlocResponse>> {
    return this.http.post<ApiResponse<BlocResponse>>(`${this.apiUrl}/blocs`, data);
  }

  createAvenue(data: { code: string; name: string; blocId: string }): Observable<ApiResponse<AvenueResponse>> {
    return this.http.post<ApiResponse<AvenueResponse>>(`${this.apiUrl}/avenues`, data);
  }

  // --- Machine à états des Parcelles ---
  updateParcelleStatus(
    id: string,
    targetStatus: ParcelleStatus
  ): Observable<ApiResponse<ParcelleResponse>> {
    const params = new HttpParams().set('targetStatus', targetStatus);
    return this.http.patch<ApiResponse<ParcelleResponse>>(
      `${this.parcellesUrl}/${id}/status`,
      null,
      { params }
    );
  }

  getParcelleById(id: string): Observable<ApiResponse<ParcelleResponse>> {
    return this.http.get<ApiResponse<ParcelleResponse>>(`${this.parcellesUrl}/${id}`);
  }

  // --- Suppression en cascade d'un site ---
  deleteSite(siteId: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/sites/${siteId}`);
  }
}