import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildApiV1Endpoint, resolveApiV1Url } from '../../core/utils/api-url.util';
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

  readonly apiV1Url = resolveApiV1Url(environment.apiUrl);
  private readonly souscripteursUrl = buildApiV1Endpoint('souscripteurs', environment.apiUrl);
  private readonly documentsUrl = buildApiV1Endpoint('documents', environment.apiUrl);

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
      `${this.souscripteursUrl}/${id}`,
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
      `${this.souscripteursUrl}/${id}/archive`,
      null,
      { params }
    );
  }

  // PUT /api/v1/souscripteurs/{id}/unarchive (operationId: unarchiveSouscripteur)
  unarchive(id: string): Observable<ApiResponseSouscripteurResponse> {
    return this.http.put<ApiResponseSouscripteurResponse>(
      `${this.souscripteursUrl}/${id}/unarchive`,
      null
    );
  }

  // DELETE /api/v1/souscripteurs/{id} (operationId: deleteSouscripteur)
  delete(id: string): Observable<ApiResponseVoid> {
    return this.http.delete<ApiResponseVoid>(`${this.souscripteursUrl}/${id}`);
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
      `${this.documentsUrl}/upload`,
      formData,
      { params }
    );
  }
}