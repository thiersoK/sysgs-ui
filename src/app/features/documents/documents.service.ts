import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
  
})
export class DocumentsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/documents`;

  downloadFicheSouscription(numeroDossier: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/souscription/${encodeURIComponent(numeroDossier)}/fiche`, { responseType: 'blob' });
  }

  downloadReleveCompte(numeroDossier: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/contrats/${encodeURIComponent(numeroDossier)}/releve`, { responseType: 'blob' });
  }

  /**
   * Télécharge l'attestation de paiement complet.
   * Protégé par le garde-fou métier côté serveur et client (soldeRestantDu === 0).
   */
  downloadAttestationPaiementComplet(numeroDossier: string, soldeRestantDu: number): Observable<Blob> {
    if (soldeRestantDu > 0) {
      throw new Error("Garde-fou métier : Impossible d'émettre l'attestation de paiement complet tant que le solde restant dû est supérieur à 0.");
    }
    return this.http.get(`${this.apiUrl}/contrats/${encodeURIComponent(numeroDossier)}/attestation-paiement`, { responseType: 'blob' });
  }
}