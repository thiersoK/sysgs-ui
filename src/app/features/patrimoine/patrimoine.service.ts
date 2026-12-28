
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  PageResponse
} from '../../core/models/api.models';

// ======================================================
// ENUMERATIONS
// ======================================================

export type ParcelleStatus =
  | 'DISPONIBLE'
  | 'RESERVEE'
  | 'SOUS_COMPROMIS'
  | 'VENDUE'
  | 'LITIGIEUSE'
  | 'INACTIF';

// ======================================================
// IMPORT RAPPORT : REPONSE
// ======================================================

export interface ImportReportResponse {
  totalRowsProcessed: number;
  sitesCreated: number;
  concessionsCreated: number;
  blocsCreated: number;
  avenuesCreated: number;
  parcellesCreated: number;
  parcellesIgnoredOrError: number;
  errors?: string[];
}  

// ======================================================
// REFERENTIELS : REPONSES
// ======================================================

export interface SiteResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ConcessionResponse {
  id: string;
  code: string;
  name: string;
  siteId: string;
  siteName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlocResponse {
  id: string;
  code: string;
  name: string;
  concessionId: string;
  concessionName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AvenueResponse {
  id: string;
  code: string;
  name: string;
  blocId: string;
  blocName: string;
  createdAt?: string;
  updatedAt?: string;
}

// ======================================================
// REFERENTIELS : REQUETES DE CREATION
// ======================================================

export interface SiteRequest {
  code: string;
  name: string;
  description?: string;
}

export interface ConcessionRequest {
  code: string;
  name: string;
  siteId: string;
}

export interface BlocRequest {
  code: string;
  name: string;
  concessionId: string;
}

export interface AvenueRequest {
  code: string;
  name: string;
  blocId: string;
}

// ======================================================
// PARCELLES
// ======================================================

export interface ParcelleResponse {
  id: string;
  matricule: string;
  numero: string;
  numeroInterne?: string;
  referenceCadastrale: string;

  largeur: number;
  longueur: number;
  superficie: number;

  prixUnitaireM2: number;
  prixTotal: number;

  status: ParcelleStatus;
  observations?: string;

  latitude?: number;
  longitude?: number;

  avenueId: string;
  avenueName: string;
  blocName: string;
  concessionName: string;
  siteName: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface ParcelleCreateRequest {
  avenueId: string;
  numero: string;
  numeroInterne?: string;
  referenceCadastrale: string;
  largeur: number;
  longueur: number;
  prixUnitaireM2: number;
  latitude?: number;
  longitude?: number;
  observations?: string;
}

export interface ParcelleSearchFilters {
  siteId?: string | null;
  concessionId?: string | null;
  blocId?: string | null;
  avenueId?: string | null;
  status?: ParcelleStatus | null;

  minPrix?: number | null;
  maxPrix?: number | null;
  minSuperficie?: number | null;
  maxSuperficie?: number | null;

  searchKeyword?: string | null;
  page?: number;
  size?: number;
  sort?: string[];
}

// ======================================================
// SERVICE
// ======================================================

@Injectable({
  providedIn: 'root'
})
export class PatrimoineService {
  private readonly http = inject(HttpClient);
  // Déclaration explicite de la propriété apiUrl pour résoudre l'erreur TS2339
  readonly apiUrl = `${environment.apiUrl}`;

  // environment.apiUrl doit contenir le préfixe de l'API,
  // par exemple http://localhost:8080/api/v1
  private readonly referentielsUrl =
    `${environment.apiUrl}/patrimoine/referentiels`;

  private readonly parcellesUrl =
    `${environment.apiUrl}/parcelles`;
    

  // ---------------- REFERENTIELS ----------------

  getSites(): Observable<ApiResponse<SiteResponse[]>> {
    return this.http.get<ApiResponse<SiteResponse[]>>(
      `${this.referentielsUrl}/sites`
    );
  }

  createSite(
    request: SiteRequest
  ): Observable<ApiResponse<SiteResponse>> {
    return this.http.post<ApiResponse<SiteResponse>>(
      `${this.referentielsUrl}/sites`,
      request
    );
  }

  // 🎯 SUPPRESSION EN CASCADE D'UN SITE
  deleteSite(siteId: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${this.referentielsUrl}/sites/${siteId}`
    );
  }

  getConcessions(
    siteId: string
  ): Observable<ApiResponse<ConcessionResponse[]>> {
    return this.http.get<ApiResponse<ConcessionResponse[]>>(
      `${this.referentielsUrl}/sites/${siteId}/concessions`
    );
  }

  createConcession(
    request: ConcessionRequest
  ): Observable<ApiResponse<ConcessionResponse>> {
    return this.http.post<ApiResponse<ConcessionResponse>>(
      `${this.referentielsUrl}/concessions`,
      request
    );
  }

  getBlocs(
    concessionId: string
  ): Observable<ApiResponse<BlocResponse[]>> {
    return this.http.get<ApiResponse<BlocResponse[]>>(
      `${this.referentielsUrl}/concessions/${concessionId}/blocs`
    );
  }

  createBloc(
    request: BlocRequest
  ): Observable<ApiResponse<BlocResponse>> {
    return this.http.post<ApiResponse<BlocResponse>>(
      `${this.referentielsUrl}/blocs`,
      request
    );
  }

  getAvenues(
    blocId: string
  ): Observable<ApiResponse<AvenueResponse[]>> {
    return this.http.get<ApiResponse<AvenueResponse[]>>(
      `${this.referentielsUrl}/blocs/${blocId}/avenues`
    );
  }

  createAvenue(
    request: AvenueRequest
  ): Observable<ApiResponse<AvenueResponse>> {
    return this.http.post<ApiResponse<AvenueResponse>>(
      `${this.referentielsUrl}/avenues`,
      request
    );
  }

  // Exportation Excel du patrimoine (Conforme endpoint OpenAPI /api/v1/reports/patrimoine/excel)[cite: 5]
  exportPatrimoineExcel(siteId?: string): Observable<Blob> {
    let params = new HttpParams();
    if (siteId) {
      params = params.set('siteId', siteId);
    }
    return this.http.get(`${environment.apiUrl}/reports/patrimoine/excel`, {
      params,
      responseType: 'blob'
    });
  }

  // Importation en masse par fichier Excel (Endpoint dédié d'importation foncière)
  // Importation en masse par fichier Excel (Conforme endpoint OpenAPI /api/v1/patrimoine/import)
  importPatrimoineExcel(file: File): Observable<ApiResponse<ImportReportResponse>> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.http.post<ApiResponse<ImportReportResponse>>(
      `${this.apiUrl}/patrimoine/import`, 
      formData
    );
  }

  // ---------------- PARCELLES ----------------

  searchParcelles(
    filters: ParcelleSearchFilters = {}
  ): Observable<ApiResponse<PageResponse<ParcelleResponse>>> {
    let params = new HttpParams();

    const scalarFilters = {
      siteId: filters.siteId,
      concessionId: filters.concessionId,
      blocId: filters.blocId,
      avenueId: filters.avenueId,
      status: filters.status,
      minPrix: filters.minPrix,
      maxPrix: filters.maxPrix,
      minSuperficie: filters.minSuperficie,
      maxSuperficie: filters.maxSuperficie,
      searchKeyword: filters.searchKeyword,
      page: filters.page ?? 0,
      size: filters.size ?? 20
    };

    for (const [key, value] of Object.entries(scalarFilters)) {
      if (
        value !== null &&
        value !== undefined &&
        value !== ''
      ) {
        params = params.set(key, String(value));
      }
    }

    for (const sortCriterion of filters.sort ?? ['matricule,ASC']) {
      params = params.append('sort', sortCriterion);
    }

    return this.http.get<
      ApiResponse<PageResponse<ParcelleResponse>>
    >(this.parcellesUrl, { params });
  }

  getParcelleById(
    id: string
  ): Observable<ApiResponse<ParcelleResponse>> {
    return this.http.get<ApiResponse<ParcelleResponse>>(
      `${this.parcellesUrl}/${id}`
    );
  }

  createParcelle(
    request: ParcelleCreateRequest
  ): Observable<ApiResponse<ParcelleResponse>> {
    return this.http.post<ApiResponse<ParcelleResponse>>(
      this.parcellesUrl,
      request
    );
  }

  updateParcelleStatus(
    id: string,
    targetStatus: ParcelleStatus
  ): Observable<ApiResponse<ParcelleResponse>> {
    return this.http.patch<ApiResponse<ParcelleResponse>>(
      `${this.parcellesUrl}/${id}/status`,
      null,
      {
        params: { targetStatus }
      }
    );
  }


  

}
