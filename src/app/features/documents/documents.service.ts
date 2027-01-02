import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DocumentsService {
  private http = inject(HttpClient);
  private readonly apiUrl: string;

  constructor() {
    const normalizedBase = environment.apiUrl.replace(/\/+$/, '');
    const apiRoot = normalizedBase.endsWith('/api/v1')
      ? normalizedBase
      : `${normalizedBase}/api/v1`;
    this.apiUrl = `${apiRoot}/documents`;
  }

  private noCacheParams(): HttpParams {
    return new HttpParams().set('_t', Date.now().toString());
  }

  downloadFicheSouscription(numeroDossier: string): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/souscription/${encodeURIComponent(numeroDossier)}/fiche`,
      { responseType: 'blob', params: this.noCacheParams() }
    );
  }

  downloadReleveCompte(numeroDossier: string): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/contrats/${encodeURIComponent(numeroDossier)}/releve`,
      { responseType: 'blob', params: this.noCacheParams() }
    );
  }

  /**
   * Télécharge l'attestation de paiement complet.
   * Protégé par le garde-fou métier côté client et serveur (soldeRestantDu <= 0).
   */
  downloadAttestationPaiementComplet(
    numeroDossier: string,
    soldeRestantDu: number
  ): Observable<Blob> {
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
      { responseType: 'blob', params: this.noCacheParams() }
    );
  }

  /**
   * Valide qu'un Blob est un vrai PDF (%PDF-), l'ouvre dans un nouvel onglet
   * et déclenche optionnellement le téléchargement local.
   */
  openAndDownloadPdf(
    source$: Observable<Blob>,
    fileName: string,
    options: { saveLocally?: boolean; popupRef?: Window | null } = {}
  ): Observable<Blob> {
    const { saveLocally = false, popupRef = null } = options;

    return source$.pipe(
      switchMap((blob) =>
        from(this.validateAndHandlePdf(blob, fileName, saveLocally, popupRef))
      )
    );
  }

  /**
   * Extrait un message lisible lorsqu'une erreur HTTP arrive sous forme de Blob.
   */
  extractBlobErrorMessage(
    error: unknown,
    fallback = 'Erreur lors du téléchargement du document.'
  ): Observable<never> {
    if (error instanceof HttpErrorResponse && error.error instanceof Blob) {
      return from(error.error.text()).pipe(
        switchMap((rawText) => {
          try {
            const parsed = JSON.parse(rawText);
            const message = parsed?.message || parsed?.error || fallback;
            return throwError(() => new Error(message));
          } catch {
            return throwError(() => new Error(rawText?.trim() || fallback));
          }
        })
      );
    }

    if (error instanceof Error) {
      return throwError(() => error);
    }

    return throwError(() => new Error(fallback));
  }

  private async validateAndHandlePdf(
    blob: Blob,
    fileName: string,
    saveLocally: boolean,
    popupRef: Window | null
  ): Promise<Blob> {
    if (!blob || blob.size === 0) {
      popupRef?.close();
      throw new Error('Le document reçu est vide (0 octet).');
    }

    const header = await blob.slice(0, 5).text();
    if (!header.startsWith('%PDF-')) {
      popupRef?.close();
      const rawBody = await blob.text();
      let message = 'La réponse reçue n’est pas un fichier PDF valide.';
      try {
        const parsed = JSON.parse(rawBody);
        message = parsed?.message || parsed?.error || message;
      } catch {
        if (rawBody.includes('<!doctype') || rawBody.includes('<html')) {
          message = 'Réponse HTML reçue au lieu d’un PDF (vérifier le routage /api/v1).';
        }
      }
      throw new Error(message);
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
    return pdfBlob;
  }
}