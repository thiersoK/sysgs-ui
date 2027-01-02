import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DocumentsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/documents`;

  downloadFicheSouscription(numeroDossier: string): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/souscription/${encodeURIComponent(numeroDossier)}/fiche`,
      { responseType: 'blob' }
    );
  }

  downloadReleveCompte(numeroDossier: string): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/contrats/${encodeURIComponent(numeroDossier)}/releve`,
      { responseType: 'blob' }
    );
  }

  /**
   * Télécharge l'attestation de paiement complet.
   * Protégé par le garde-fou métier côté client et serveur (soldeRestantDu <= 0).
   */
  downloadAttestationPaiementComplet(numeroDossier: string, soldeRestantDu: number): Observable<Blob> {
    if (soldeRestantDu > 0) {
      return throwError(
        () =>
          new Error(
            "Garde-fou métier : Impossible d'émettre l'attestation de paiement complet tant que le solde restant dû est supérieur à 0."
          )
      );
    }
    return this.http.get(
      `${this.apiUrl}/contrats/${encodeURIComponent(numeroDossier)}/attestation-paiement`,
      { responseType: 'blob' }
    );
  }

  /**
   * Télécharge et ouvre automatiquement un PDF dans un nouvel onglet.
   * Optionnellement déclenche aussi le téléchargement local.
   */
  openAndDownloadPdf(
    source$: Observable<Blob>,
    fileName: string,
    options: { saveLocally?: boolean; popupRef?: Window | null } = {}
  ): Observable<Blob> {
    const { saveLocally = false, popupRef = null } = options;

    return source$.pipe(
      tap((blob) => {
        if (!blob || blob.size === 0) {
          throw new Error('Le document reçu est vide (0 octet).');
        }

        const pdfBlob =
          blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
        const objectUrl = URL.createObjectURL(pdfBlob);

        if (popupRef && !popupRef.closed) {
          popupRef.location.href = objectUrl;
        } else {
          window.open(objectUrl, '_blank', 'noopener,noreferrer');
        }

        if (saveLocally) {
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = fileName;
          link.rel = 'noopener';
          document.body.appendChild(link);
          link.click();
          link.remove();
        }

        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      })
    );
  }
}