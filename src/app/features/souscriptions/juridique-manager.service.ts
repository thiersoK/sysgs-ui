import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildApiV1Endpoint } from '../../core/utils/api-url.util';
import {
  AvenantCreateRequest,
  AvenantResponse,
  ContentieuxCreateRequest,
  ContentieuxResponse,
  DossierSouscriptionResponse
} from '../../api-services/models';

@Injectable({
  providedIn: 'root'
})
export class JuridiqueManagerService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';

  private readonly avenantsUrl = buildApiV1Endpoint('avenants', this.apiBaseUrl);
  private readonly contentieuxUrl = buildApiV1Endpoint('contentieux', this.apiBaseUrl);
  private readonly souscriptionsUrl = buildApiV1Endpoint('souscriptions', this.apiBaseUrl);

  // --- GESTION DES AVENANTS ---
  getAvenantsByDossier(dossierId: string): Observable<AvenantResponse[]> {
    return this.http.get<AvenantResponse[]>(`${this.avenantsUrl}/dossier/${dossierId}`);
  }

  createAvenant(data: AvenantCreateRequest): Observable<AvenantResponse> {
    return this.http.post<AvenantResponse>(this.avenantsUrl, data);
  }

  // --- GESTION DES CONTENTIEUX ET MISES EN DEMEURE ---
  getContentieuxByDossier(dossierId: string): Observable<ContentieuxResponse[]> {
    return this.http.get<ContentieuxResponse[]>(`${this.contentieuxUrl}/dossier/${dossierId}`);
  }

  createContentieux(data: ContentieuxCreateRequest): Observable<ContentieuxResponse> {
    return this.http.post<ContentieuxResponse>(this.contentieuxUrl, data);
  }

  /**
   * Télécharger la notice de contentieux / mise en demeure au format PDF.
   */
  downloadNoticeContentieuxPdf(contentieuxId: string): Observable<Blob> {
    return this.http.get(`${this.contentieuxUrl}/${contentieuxId}/pdf`, {
      responseType: 'blob'
    });
  }

  resoudreContentieux(contentieuxId: string): Observable<void> {
    return this.http.patch<void>(`${this.contentieuxUrl}/${contentieuxId}/resoudre`, {});
  }

  // --- Gestion du statut des Dossiers (aligné sur OpenAPI) ---
  suspendreDossier(dossierId: string, motif: string): Observable<DossierSouscriptionResponse> {
    const params = new HttpParams().set('motif', motif);
    return this.http.put<DossierSouscriptionResponse>(
      `${this.souscriptionsUrl}/${dossierId}/suspend`,
      null,
      { params }
    );
  }

  reactiverDossier(dossierId: string): Observable<DossierSouscriptionResponse> {
    return this.http.put<DossierSouscriptionResponse>(
      '${this.souscriptionsUrl}/${dossierId}/reactivate',
      null
    );
  }
}