import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CompteFondationRequest {
  nom: string;
  numeroCompte: string;
  devise: string;
  soldeActuel: number;
  isActive: boolean;
  description?: string;
}

export interface CompteFondationResponse {
  id: string;
  nom: string;
  numeroCompte: string;
  devise: string;
  soldeActuel: number;
  isActive: boolean;
  description?: string;
  dateCreation?: string;
  dateModification?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CompteFondationService {
  private http = inject(HttpClient);

  private getBaseUrl(): string {
    const api = environment.apiUrl || '';
    return api.endsWith('/api/v1') ? api.substring(0, api.length - 7) : api;
  }

  private apiUrl = `${this.getBaseUrl()}/api/v1/comptes-fondation`;

  creerCompte(request: CompteFondationRequest): Observable<CompteFondationResponse> {
    return this.http.post<CompteFondationResponse>(this.apiUrl, request);
  }

  modifierCompte(id: string, request: CompteFondationRequest): Observable<CompteFondationResponse> {
    return this.http.put<CompteFondationResponse>(`${this.apiUrl}/${id}`, request);
  }

  getCompteById(id: string): Observable<CompteFondationResponse> {
    return this.http.get<CompteFondationResponse>(`${this.apiUrl}/${id}`);
  }

  getAllComptes(): Observable<CompteFondationResponse[]> {
    return this.http.get<CompteFondationResponse[]>(this.apiUrl);
  }

  getComptesActifs(): Observable<CompteFondationResponse[]> {
    return this.http.get<CompteFondationResponse[]>(`${this.apiUrl}/actifs`);
  }

  changerStatutCompte(id: string, active: boolean): Observable<void> {
    const params = new HttpParams().set('active', active.toString());
    return this.http.patch<void>(`${this.apiUrl}/${id}/status`, null, { params });
  }
}