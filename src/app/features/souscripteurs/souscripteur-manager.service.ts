// import { Injectable, inject } from '@angular/core';
// import { HttpClient, HttpParams } from '@angular/common/http';
// import { Observable } from 'rxjs';
// import { SouscripteursService } from '../../api-services/services';
// import {
//   SouscripteurCreateRequest,
//   SouscripteurUpdateRequest,
//   ApiResponsePageSouscripteurResponse,
//   ApiResponseSouscripteurResponse,
//   ApiResponseDocumentResponse,
//   ApiResponseVoid,
// } from '../../api-services/models';

// @Injectable({
//   providedIn: 'root',
// })
// export class SouscripteurManagerService {
//   private apiSouscripteurs = inject(SouscripteursService);
//   private http = inject(HttpClient);

//   // Lister les souscripteurs avec pagination et filtre archivage (Conforme OpenAPI)
//   getAll(
//     page: number = 0,
//     size: number = 20,
//     sort: string = 'createdAt,desc',
//     includeArchived: boolean = false
//   ): Observable<ApiResponsePageSouscripteurResponse> {
//     return this.apiSouscripteurs.getAllSouscripteurs({ page, size, sort, includeArchived });
//   }

//   // Obtenir un souscripteur par ID
//   getById(id: string): Observable<ApiResponseSouscripteurResponse> {
//     return this.apiSouscripteurs.getSouscripteurById({ id });
//   }

//   // Créer un souscripteur (Personne Physique ou Morale)
//   create(data: SouscripteurCreateRequest): Observable<ApiResponseSouscripteurResponse> {
//     return this.apiSouscripteurs.createSouscripteur({ body: data });
//   }

//   // Mettre à jour un souscripteur existant (PUT /api/v1/souscripteurs/{id})
//   update(id: string, data: SouscripteurUpdateRequest): Observable<ApiResponseSouscripteurResponse> {
//     return this.http.put<ApiResponseSouscripteurResponse>(`/api/v1/souscripteurs/${id}`, data);
//   }

//   // Archiver logiquement un souscripteur (PUT /api/v1/souscripteurs/{id}/archive?motif=...)
//   archive(id: string, motif?: string): Observable<ApiResponseSouscripteurResponse> {
//     let params = new HttpParams();
//     if (motif && motif.trim().length > 0) {
//       params = params.set('motif', motif.trim());
//     }
//     return this.http.put<ApiResponseSouscripteurResponse>(
//       `/api/v1/souscripteurs/${id}/archive`,
//       null,
//       { params }
//     );
//   }

//   // Réactiver un souscripteur archivé (PUT /api/v1/souscripteurs/{id}/unarchive)
//   unarchive(id: string): Observable<ApiResponseSouscripteurResponse> {
//     return this.http.put<ApiResponseSouscripteurResponse>(
//       `/api/v1/souscripteurs/${id}/unarchive`,
//       null
//     );
//   }

//   // Supprimer un souscripteur (DELETE /api/v1/souscripteurs/{id})
//   delete(id: string): Observable<ApiResponseVoid> {
//     return this.http.delete<ApiResponseVoid>(`/api/v1/souscripteurs/${id}`);
//   }

//   // Téléverser une pièce d'identité ou un document rattaché au souscripteur
//   uploadDocument(souscripteurId: string, file: File): Observable<ApiResponseDocumentResponse> {
//     const formData = new FormData();
//     formData.append('file', file);
//     return this.http.post<ApiResponseDocumentResponse>(
//       `/api/v1/documents/upload?entityType=SOUSCRIPTEUR&entityId=${souscripteurId}`,
//       formData
//     );
//   }
// }

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SouscripteursService } from '../../api-services/services';
import {
  SouscripteurCreateRequest,
  SouscripteurUpdateRequest,
  ApiResponsePageResponseSouscripteurResponse,
  ApiResponseSouscripteurResponse,
  ApiResponseDocumentResponse,
  ApiResponseVoid,
} from '../../api-services/models';

@Injectable({
  providedIn: 'root',
})
export class SouscripteurManagerService {
  private readonly apiSouscripteurs = inject(SouscripteursService);
  private readonly http = inject(HttpClient);

  // Normalise 'http://localhost:8080/api/v1' ou 'http://localhost:8080' -> 'http://localhost:8080/api/v1'
  private readonly apiV1Url = (() => {
    const clean = environment.apiUrl.replace(/\/+$/, '');
    return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
  })();

  // GET /api/v1/souscripteurs (operationId: getAllSouscripteurs)
  getAll(
    page: number = 0,
    size: number = 20,
    sort: string = 'createdAt,desc',
    includeArchived: boolean = false
  ): Observable<ApiResponsePageResponseSouscripteurResponse> {
    return this.apiSouscripteurs.getAllSouscripteurs({ page, size, sort, includeArchived });
  }

  // GET /api/v1/souscripteurs/{id} (operationId: getSouscripteurById)
  getById(id: string): Observable<ApiResponseSouscripteurResponse> {
    return this.apiSouscripteurs.getSouscripteurById({ id });
  }

  // POST /api/v1/souscripteurs (operationId: createSouscripteur)
  create(data: SouscripteurCreateRequest): Observable<ApiResponseSouscripteurResponse> {
    return this.apiSouscripteurs.createSouscripteur({ body: data });
  }

  // PUT /api/v1/souscripteurs/{id} (operationId: updateSouscripteur)
  update(id: string, data: SouscripteurUpdateRequest): Observable<ApiResponseSouscripteurResponse> {
    return this.http.put<ApiResponseSouscripteurResponse>(
      `${this.apiV1Url}/souscripteurs/${id}`,
      data
    );
  }

  // PUT /api/v1/souscripteurs/{id}/archive?motif=... (operationId: archiveSouscripteur)
  archive(id: string, motif?: string): Observable<ApiResponseSouscripteurResponse> {
    let params = new HttpParams();
    if (motif && motif.trim().length > 0) {
      params = params.set('motif', motif.trim());
    }
    return this.http.put<ApiResponseSouscripteurResponse>(
      `${this.apiV1Url}/souscripteurs/${id}/archive`,
      null,
      { params }
    );
  }

  // PUT /api/v1/souscripteurs/{id}/unarchive (operationId: unarchiveSouscripteur)
  unarchive(id: string): Observable<ApiResponseSouscripteurResponse> {
    return this.http.put<ApiResponseSouscripteurResponse>(
      `${this.apiV1Url}/souscripteurs/${id}/unarchive`,
      null
    );
  }

  // DELETE /api/v1/souscripteurs/{id} (operationId: deleteSouscripteur)
  delete(id: string): Observable<ApiResponseVoid> {
    return this.http.delete<ApiResponseVoid>(`${this.apiV1Url}/souscripteurs/${id}`);
  }

  // POST /api/v1/documents/upload?entityType=...&entityId=... (operationId: uploadDocument)
  uploadDocument(
    souscripteurId: string,
    file: File,
    entityType: string = 'SOUSCRIPTEUR'
  ): Observable<ApiResponseDocumentResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const params = new HttpParams()
      .set('entityType', entityType)
      .set('entityId', souscripteurId);

    return this.http.post<ApiResponseDocumentResponse>(
      `${this.apiV1Url}/documents/upload`,
      formData,
      { params }
    );
  }
}