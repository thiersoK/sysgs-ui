import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api.models';

@Injectable({
  providedIn: 'root'
})
export class VerifyReceiptService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/public/receipts/verify`;

  verifyReceipt(reference: string): Observable<ApiResponse<Record<string, any>>> {
    return this.http.get<ApiResponse<Record<string, any>>>(`${this.apiUrl}/${reference}`);
  }
}