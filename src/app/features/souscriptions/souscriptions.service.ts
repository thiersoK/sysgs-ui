import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildApiV1Endpoint } from '../../core/utils/api-url.util';
import { ApiResponse, PageResponse } from '../../core/models/api.models';

export interface DossierSouscriptionResponse {
  id: string;
  numeroDossier: string;
  souscripteurId: string;
  souscripteurDesignation: string;
  parcelleId: string;
  parcelleMatricule: string;
  prixTotal: number;
  dureePrevueMois: number;
  dateOuverture: string;
  status: 'EN_ATTENTE_VALIDATION' | 'EN_COURS_DE_PAIEMENT' | 'SOLDE' | 'SUSPENDU' | 'ANNULE';
  notesContractuelles: string;
  agentInitiateurName: string;
}

@Injectable({
  providedIn: 'root'
})
export class SouscriptionsService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';
  private readonly apiUrl = buildApiV1Endpoint('souscriptions', this.apiBaseUrl);

  getDossiers(page = 0, size = 20): Observable<ApiResponse<PageResponse<DossierSouscriptionResponse>>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ApiResponse<PageResponse<DossierSouscriptionResponse>>>(this.apiUrl, { params });
  }

  validateDossier(id: string): Observable<ApiResponse<DossierSouscriptionResponse>> {
    return this.http.put<ApiResponse<DossierSouscriptionResponse>>(`${this.apiUrl}/${id}/validate`, {});
  }

  cancelDossier(id: string, motif: string): Observable<ApiResponse<DossierSouscriptionResponse>> {
    return this.http.put<ApiResponse<DossierSouscriptionResponse>>(`${this.apiUrl}/${id}/cancel`, null, {
      params: { motif }
    });
  }
}