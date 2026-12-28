import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, JwtResponse, LoginRequest } from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/auth`;

  currentUser = signal<JwtResponse | null>(this.getStoredUser());

  login(credentials: LoginRequest): Observable<ApiResponse<JwtResponse>> {
    return this.http.post<ApiResponse<JwtResponse>>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        if (response.data) {
          localStorage.setItem('sys_gs_token', response.data.token);
          localStorage.setItem('sys_gs_refresh', response.data.refreshToken);
          localStorage.setItem('sys_gs_user', JSON.stringify(response.data));
          this.currentUser.set(response.data);
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem('sys_gs_token');
    localStorage.removeItem('sys_gs_refresh');
    localStorage.removeItem('sys_gs_user');
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem('sys_gs_token');
  }

  private getStoredUser(): JwtResponse | null {
    const user = localStorage.getItem('sys_gs_user');
    return user ? JSON.parse(user) : null;
  }
}