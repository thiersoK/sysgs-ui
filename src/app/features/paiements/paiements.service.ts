import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api.models';

export interface PaiementRequest {
  dossierId: string;
  compteDestinataireId: string;
  montant: number;
  datePaiement: string;
  modePaiement: 'ESPECES' | 'VIREMENT_BANCAIRE' | 'CHEQUE' | 'MOBILE_MONEY';
  motif?: string;
}

export interface PaiementResponse {
  id: string;
  referenceRecu: string;
  dossierId: string;
  referenceDossier: string;
  nomCompteDestinataire: string;
  montant: number;
  datePaiement: string;
  modePaiement: string;
  referenceTransaction?: string;
  status: 'VALIDE' | 'ANNULE' | 'EN_ATTENTE';
  motif?: string;
  nomAgentCaissier: string;
  soldeRestantDu: number;
}

@Injectable({
  providedIn: 'root'
})
export class PaiementsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/paiements`;

  getPaiementsByDossier(dossierId: string): Observable<ApiResponse<PaiementResponse[]>> {
    return this.http.get<ApiResponse<PaiementResponse[]>>(`${this.apiUrl}/dossier/${dossierId}`);
  }

  enregistrerPaiement(data: PaiementRequest): Observable<ApiResponse<PaiementResponse>> {
    return this.http.post<ApiResponse<PaiementResponse>>(this.apiUrl, data);
  }

  annulerPaiement(id: string, motif: string): Observable<ApiResponse<PaiementResponse>> {
    const params = new HttpParams().set('motif', motif);
    return this.http.post<ApiResponse<PaiementResponse>>(`${this.apiUrl}/${id}/cancel`, null, { params });
  }
}