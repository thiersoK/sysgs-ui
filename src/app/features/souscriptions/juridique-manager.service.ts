import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AvenantCreateRequest, AvenantResponse, ContentieuxCreateRequest, ContentieuxResponse, DossierSouscriptionResponse } from '../../api-services/models';


@Injectable({
  providedIn: 'root'
})
export class JuridiqueManagerService {
  private http = inject(HttpClient);

  // --- GESTION DES AVENANTS ---
  getAvenantsByDossier(dossierId: string): Observable<AvenantResponse[]> {
    return this.http.get<AvenantResponse[]>(`/api/v1/avenants/dossier/${dossierId}`);
  }

  createAvenant(data: AvenantCreateRequest): Observable<AvenantResponse> {
    return this.http.post<AvenantResponse>('/api/v1/avenants', data);
  }

  // --- GESTION DES CONTENTIEUX ET MISES EN DEMEURE ---
  getContentieuxByDossier(dossierId: string): Observable<ContentieuxResponse[]> {
    return this.http.get<ContentieuxResponse[]>(`/api/v1/contentieux/dossier/${dossierId}`);
  }

  createContentieux(data: ContentieuxCreateRequest): Observable<ContentieuxResponse> {
    return this.http.post<ContentieuxResponse>('/api/v1/contentieux', data);
  }

  /**
   * 🎯 AJOUTÉ : Télécharger la notice de contentieux / mise en demeure au format PDF
     */
  downloadNoticeContentieuxPdf(contentieuxId: string): Observable<Blob> {
    return this.http.get(`/api/v1/contentieux/${contentieuxId}/pdf`, {
      responseType: 'blob'
    });
  }

  // updateStatutDossier(dossierId: string, nouveauStatut: string, motif: string): Observable<any> {
  //   return this.http.patch(`api/v1/dossiers/${dossierId}/statut`, {
  //     nouveauStatut,
  //     motif
  //   });
  // }

  resoudreContentieux(contentieuxId: string): Observable<void> {
    return this.http.patch<void>(`/api/v1/contentieux/${contentieuxId}/resoudre`, {});
  }

  // --- Gestion du statut des Dossiers (aligné sur OpenAPI) ---
  suspendreDossier(dossierId: string, motif: string): Observable<DossierSouscriptionResponse> {
    const params = new HttpParams().set('motif', motif);
    return this.http.put<DossierSouscriptionResponse>(`/api/v1/souscriptions/${dossierId}/suspend`, null, { params });
  }

  reactiverDossier(dossierId: string): Observable<DossierSouscriptionResponse> {
    return this.http.put<DossierSouscriptionResponse>(`/api/v1/souscriptions/${dossierId}/reactivate`, null);
  }

}   