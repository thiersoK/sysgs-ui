import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { 
  ApiResponseListPaiementResponse, 
  ApiResponseListPaymentInstallment, 
  ApiResponseMapTrancheAncienneteBigDecimal, 
  ApiResponsePaiementResponse, 
  ContentieuxCreateRequest, 
  ContentieuxResponse, 
  PaiementRequest,
  CompteFondationResponse 
} from '../../api-services/models';

@Injectable({
  providedIn: 'root'
})
export class RecouvrementService {
  private http = inject(HttpClient);

  enregistrerPaiement(payload: PaiementRequest): Observable<ApiResponsePaiementResponse> {
    return this.http.post<ApiResponsePaiementResponse>('/api/v1/paiements', payload);
  }

  annulerPaiement(id: string, motif: string): Observable<ApiResponsePaiementResponse> {
    const params = new HttpParams().set('motif', motif);
    return this.http.post<ApiResponsePaiementResponse>(`/api/v1/paiements/${id}/cancel`, null, { params });
  }

  getPaiementsByDossier(numeroDossier: string): Observable<ApiResponseListPaiementResponse> {
    return this.http.get<ApiResponseListPaiementResponse>(`/api/v1/paiements/dossier/${numeroDossier}`);
  }

  getEcheancier(numeroDossier: string): Observable<ApiResponseListPaymentInstallment> {
    return this.http.get<ApiResponseListPaymentInstallment>(`/api/v1/contrats/${numeroDossier}/echeancier`);
  }

  getBalanceAgee(siteId?: string): Observable<ApiResponseMapTrancheAncienneteBigDecimal> {
    let params = new HttpParams();
    if (siteId) params = params.set('siteId', siteId);
    return this.http.get<ApiResponseMapTrancheAncienneteBigDecimal>('/api/v1/recouvrement/balance-agee', { params });
  }

  // Récupérer les comptes de trésorerie actifs pour la sélection
  getComptesActifs(): Observable<CompteFondationResponse[]> {
    return this.http.get<CompteFondationResponse[]>('/api/v1/comptes-fondation/actifs');
  }

  creerContentieux(payload: ContentieuxCreateRequest): Observable<ContentieuxResponse> {
    return this.http.post<ContentieuxResponse>('/api/v1/contentieux', payload);
  }

  getContentieuxByDossier(dossierId: string): Observable<ContentieuxResponse[]> {
    return this.http.get<ContentieuxResponse[]>(`/api/v1/contentieux/dossier/${dossierId}`);
  }

  telechargerRecuPdf(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/paiements/${id}/recu-pdf`, { responseType: 'blob' });
  }
}