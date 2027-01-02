// // import { HttpClient, HttpParams } from "@angular/common/http";
// // import { inject, Injectable } from "@angular/core";
// // import { AdminResetPasswordRequest, ApiResponseListRoleResponse, ApiResponsePageUserResponse, ApiResponseUserResponse, ApiResponseVoid, UserCreateRequest, UserUpdateRequest } from "../../api-services/models";

// // // Extrait des signatures conformes à openapi_2.json
// // @Injectable({ providedIn: 'root' })
// // export class UtilisateursService {
// //   private http = inject(HttpClient);

// //   getAllUsers(page = 0, size = 20, sortBy = 'dateCreation', sortDir = 'desc', statut?: string) {
// //     let params = new HttpParams()
// //       .set('page', page)
// //       .set('size', size)
// //       .set('sortBy', sortBy)
// //       .set('sortDir', sortDir);
// //     if (statut) params = params.set('statut', statut);
// //     return this.http.get<ApiResponsePageUserResponse>(`/api/v1/users`, { params });
// //   }

// //   createUser(body: UserCreateRequest) {
// //     return this.http.post<ApiResponseUserResponse>(`/api/v1/users`, body);
// //   }

// //   updateUser(id: string, body: UserUpdateRequest) {
// //     return this.http.put<ApiResponseUserResponse>(`/api/v1/users/${id}`, body);
// //   }

// //   getAllRoles() {
// //     return this.http.get<ApiResponseListRoleResponse>(`/api/v1/users/roles`);
// //   }

// //   changeStatus(id: string, status: 'ACTIF' | 'INACTIF' | 'BLOQUE' | 'SUSPENDU') {
// //     const params = new HttpParams().set('status', status);
// //     return this.http.patch<ApiResponseVoid>(`/api/v1/users/${id}/status`, null, { params });
// //   }

// //   resetPasswordByAdmin(id: string, body: AdminResetPasswordRequest) {
// //     return this.http.patch<ApiResponseVoid>(`/api/v1/users/${id}/reset-password`, body);
// //   }
// // }

// import { HttpClient, HttpParams } from '@angular/common/http';
// import { inject, Injectable } from '@angular/core';
// import {
//   AdminResetPasswordRequest,
//   ApiResponseListRoleResponse,
//   ApiResponsePageUserResponse,
//   ApiResponseUserResponse,
//   ApiResponseVoid,
//   PermissionCreateRequest,
//   PermissionResponse,
//   PermissionUpdateRequest,
//   RoleCreateRequest,
//   RoleResponse,
//   RoleUpdateRequest,
//   UserCreateRequest,
//   UserUpdateRequest,
// } from '../../api-services/models';

// export type UserStatusFilter = 'ACTIF' | 'INACTIF' | 'BLOQUE' | 'SUSPENDU';

// @Injectable({ providedIn: 'root' })
// export class UtilisateursService {
//   private readonly http = inject(HttpClient);
//   private readonly usersUrl = '/api/v1/users';
//   private readonly rolesUrl = '/api/v1/roles';
//   private readonly permissionsUrl = '/api/v1/permissions';

//   // --- Utilisateurs ---
//   getAllUsers(
//     page = 0,
//     size = 50,
//     sortBy = 'dateCreation',
//     sortDir: 'asc' | 'desc' = 'desc',
//     statut?: UserStatusFilter | ''
//   ) {
//     let params = new HttpParams()
//       .set('page', page)
//       .set('size', size)
//       .set('sortBy', sortBy)
//       .set('sortDir', sortDir);

//     if (statut) {
//       params = params.set('statut', statut);
//     }

//     return this.http.get<ApiResponsePageUserResponse>(this.usersUrl, { params });
//   }

//   getUserById(id: string) {
//     return this.http.get<ApiResponseUserResponse>(`${this.usersUrl}/${id}`);
//   }

//   createUser(body: UserCreateRequest) {
//     return this.http.post<ApiResponseUserResponse>(this.usersUrl, body);
//   }

//   updateUser(id: string, body: UserUpdateRequest) {
//     return this.http.put<ApiResponseUserResponse>(`${this.usersUrl}/${id}`, body);
//   }

//   deleteUser(id: string) {
//     return this.http.delete<ApiResponseVoid>(`${this.usersUrl}/${id}`);
//   }

//   changeStatus(id: string, status: UserStatusFilter) {
//     const params = new HttpParams().set('status', status);
//     return this.http.patch<ApiResponseVoid>(`${this.usersUrl}/${id}/status`, null, { params });
//   }

//   resetPasswordByAdmin(id: string, body: AdminResetPasswordRequest) {
//     return this.http.patch<ApiResponseVoid>(`${this.usersUrl}/${id}/reset-password`, body);
//   }

//   getUserRolesSummary() {
//     return this.http.get<ApiResponseListRoleResponse>(`${this.usersUrl}/roles`);
//   }

//   // --- Rôles ---
//   getAllRoles() {
//     return this.http.get<RoleResponse[]>(this.rolesUrl);
//   }

//   getRoleById(id: string) {
//     return this.http.get<RoleResponse>(`${this.rolesUrl}/${id}`);
//   }

//   createRole(body: RoleCreateRequest) {
//     return this.http.post<RoleResponse>(this.rolesUrl, body);
//   }

//   updateRole(id: string, body: RoleUpdateRequest) {
//     return this.http.put<RoleResponse>(`${this.rolesUrl}/${id}`, body);
//   }

//   deleteRole(id: string) {
//     return this.http.delete<void>(`${this.rolesUrl}/${id}`);
//   }

//   // --- Permissions ---
//   getAllPermissions() {
//     return this.http.get<PermissionResponse[]>(this.permissionsUrl);
//   }

//   getPermissionById(id: string) {
//     return this.http.get<PermissionResponse>(`${this.permissionsUrl}/${id}`);
//   }

//   createPermission(body: PermissionCreateRequest) {
//     return this.http.post<PermissionResponse>(this.permissionsUrl, body);
//   }

//   updatePermission(id: string, body: PermissionUpdateRequest) {
//     return this.http.put<PermissionResponse>(`${this.permissionsUrl}/${id}`, body);
//   }

//   deletePermission(id: string) {
//     return this.http.delete<void>(`${this.permissionsUrl}/${id}`);
//   }
// }

import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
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

  private readonly apiV1Url = (() => {
    const clean = environment.apiUrl.replace(/\/+$/, '');
    return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
  })();

  private readonly usersUrl = `${this.apiV1Url}/users`;
  private readonly rolesUrl = `${this.apiV1Url}/roles`;
  private readonly permissionsUrl = `${this.apiV1Url}/permissions`;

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