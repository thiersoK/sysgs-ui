import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildApiV1Endpoint } from '../../core/utils/api-url.util';
import {
  AdminResetPasswordRequest,
  ApiResponseListRoleResponse,
  ApiResponsePageResponseUserResponse,
  ApiResponseUserResponse,
  ApiResponseVoid,
  PermissionCreateRequest,
  PermissionResponse,
  PermissionUpdateRequest,
  RoleCreateRequest,
  RoleResponse,
  RoleUpdateRequest,
  UserCreateRequest,
  UserUpdateRequest,
} from '../../api-services/models';

export type UserStatusFilter = 'ACTIF' | 'INACTIF' | 'BLOQUE' | 'SUSPENDU';

@Injectable({ providedIn: 'root' })
export class UtilisateursService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';

  private readonly usersUrl = buildApiV1Endpoint('users', this.apiBaseUrl);
  private readonly rolesUrl = buildApiV1Endpoint('roles', this.apiBaseUrl);
  private readonly permissionsUrl = buildApiV1Endpoint('permissions', this.apiBaseUrl);

  // --- Utilisateurs ---
  getAllUsers(
    page = 0,
    size = 50,
    sortBy = 'dateCreation',
    sortDir: 'asc' | 'desc' = 'desc',
    statut?: UserStatusFilter | ''
  ) {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sortBy', sortBy)
      .set('sortDir', sortDir);

    if (statut) {
      params = params.set('statut', statut);
    }

    return this.http.get<ApiResponsePageResponseUserResponse>(this.usersUrl, { params });
  }

  getUserById(id: string) {
    return this.http.get<ApiResponseUserResponse>(`${this.usersUrl}/${id}`);
  }

  createUser(body: UserCreateRequest) {
    return this.http.post<ApiResponseUserResponse>(this.usersUrl, body);
  }

  updateUser(id: string, body: UserUpdateRequest) {
    return this.http.put<ApiResponseUserResponse>(`${this.usersUrl}/${id}`, body);
  }

  deleteUser(id: string) {
    return this.http.delete<ApiResponseVoid>(`${this.usersUrl}/${id}`);
  }

  changeStatus(id: string, status: UserStatusFilter) {
    const params = new HttpParams().set('status', status);
    return this.http.patch<ApiResponseVoid>(`${this.usersUrl}/${id}/status`, null, { params });
  }

  resetPasswordByAdmin(id: string, body: AdminResetPasswordRequest) {
    return this.http.patch<ApiResponseVoid>(`${this.usersUrl}/${id}/reset-password`, body);
  }

  getUserRolesSummary() {
    return this.http.get<ApiResponseListRoleResponse>(`${this.usersUrl}/roles`);
  }

  // --- Rôles ---
  getAllRoles() {
    return this.http.get<RoleResponse[]>(this.rolesUrl);
  }

  getAllRolesUnwrapped() {
    return this.getUserRolesSummary().pipe(map((res) => res.data ?? []));
  }

  getRoleById(id: string) {
    return this.http.get<RoleResponse>(`${this.rolesUrl}/${id}`);
  }

  createRole(body: RoleCreateRequest) {
    return this.http.post<RoleResponse>(this.rolesUrl, body);
  }

  updateRole(id: string, body: RoleUpdateRequest) {
    return this.http.put<RoleResponse>(`${this.rolesUrl}/${id}`, body);
  }

  deleteRole(id: string) {
    return this.http.delete<void>(`${this.rolesUrl}/${id}`);
  }

  // --- Permissions ---
  getAllPermissions() {
    return this.http.get<PermissionResponse[]>(this.permissionsUrl);
  }

  getPermissionById(id: string) {
    return this.http.get<PermissionResponse>(`${this.permissionsUrl}/${id}`);
  }

  createPermission(body: PermissionCreateRequest) {
    return this.http.post<PermissionResponse>(this.permissionsUrl, body);
  }

  updatePermission(id: string, body: PermissionUpdateRequest) {
    return this.http.put<PermissionResponse>(`${this.permissionsUrl}/${id}`, body);
  }

  deletePermission(id: string) {
    return this.http.delete<void>(`${this.permissionsUrl}/${id}`);
  }
}