import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  JwtResponse,
  LoginRequest
  } from '../models/api.models';
import { RefreshTokenRequest } from '../../api-services/models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private readonly authUrl = this.baseUrl.endsWith('/api/v1')
    ? `${this.baseUrl}/auth`
    : `${this.baseUrl}/api/v1/auth`;

  readonly currentUser = signal<JwtResponse | null>(this.getStoredUser());

  login(credentials: LoginRequest): Observable<ApiResponse<JwtResponse>> {
    return this.http.post<ApiResponse<JwtResponse>>(`${this.authUrl}/login`, credentials).pipe(
      tap((response) => this.persistSession(response.data))
    );
  }

  refreshToken(): Observable<ApiResponse<JwtResponse>> {
    const refreshToken = this.getRefreshToken();
    const payload: RefreshTokenRequest = { refreshToken: refreshToken ?? '' };

    return this.http.post<ApiResponse<JwtResponse>>(`${this.authUrl}/refresh`, payload).pipe(
      tap((response) => this.persistSession(response.data))
    );
  }

  logout(): void {
    localStorage.removeItem('sys_gs_token');
    localStorage.removeItem('sys_gs_refresh');
    localStorage.removeItem('sys_gs_user');
    this.currentUser.set(null);
  }

  getToken(): string | null {
    const token = localStorage.getItem('sys_gs_token');
    if (!token || token === 'null' || token === 'undefined') {
      return null;
    }
    return token.trim();
  }

  getRefreshToken(): string | null {
    const refresh = localStorage.getItem('sys_gs_refresh');
    if (!refresh || refresh === 'null' || refresh === 'undefined') {
      return null;
    }
    return refresh.trim();
  }

  private persistSession(data?: JwtResponse | null): void {
    if (!data?.token) {
      return;
    }
    localStorage.setItem('sys_gs_token', data.token);
    if (data.refreshToken) {
      localStorage.setItem('sys_gs_refresh', data.refreshToken);
    }
    localStorage.setItem('sys_gs_user', JSON.stringify(data));
    this.currentUser.set(data);
  }

  private getStoredUser(): JwtResponse | null {
    const raw = localStorage.getItem('sys_gs_user');
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as JwtResponse;
    } catch {
      localStorage.removeItem('sys_gs_user');
      return null;
    }
  }
}