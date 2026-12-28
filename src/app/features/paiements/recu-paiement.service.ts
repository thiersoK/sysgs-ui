import { Injectable, inject } from '@angular/core';
import { Observable, throwError, timer } from 'rxjs';
import { map, switchMap, retry } from 'rxjs/operators'; // Ajustez le chemin selon votre structure
import { GestionDocumentaireService } from '../../api-services/services';

@Injectable({
  providedIn: 'root'
})
export class RecuPaiementService {
  private documentsService = inject(GestionDocumentaireService);

  /**
   * Télécharge le reçu PDF d'un paiement stocké dans Supabase S3.
   * Gère l'asynchronisme de l'événement backend via un mécanisme de réessai (polling).
   */
  telechargerRecuPaiement(paiementId: string, referenceRecu?: string): Observable<void> {
    return this.rechercherDocumentPaiementAvecRetry(paiementId).pipe(
      switchMap((document: any) => {
        const documentId = document.id;
        const fileName = document.fileName || `RECU_${referenceRecu || paiementId}.pdf`;

        // Appel de l'endpoint OpenAPI : GET /api/v1/documents/{id}/download
        return this.documentsService.downloadDocument({ id: documentId }).pipe(
          map((fileBlob: any) => {
            const blob = fileBlob instanceof Blob ? fileBlob : new Blob([fileBlob], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.click();
            window.URL.revokeObjectURL(url);
          })
        );
      })
    );
  }

  /**
   * Recherche le document associé au paiement avec un mécanisme de réessai 
   * pour contrer le délai de traitement asynchrone de PaiementEventListener.
   */
  private rechercherDocumentPaiementAvecRetry(paiementId: string): Observable<any> {
    // Appel OpenAPI : GET /api/v1/documents/entity/{entityType}/{entityId}
    return this.documentsService.getDocumentsByEntity({ 
      entityType: 'PAIEMENT', 
      entityId: paiementId 
    }).pipe(
      map((res: any) => {
        let jsonRes = res;
        // Gestion de la conversion Blob si le retour est brut
        if (res instanceof Blob) {
          // Note: Si le service renvoie déjà du JSON parsé, cette vérification est transparente
          return res; 
        }
        return jsonRes?.data || jsonRes;
      }),
      switchMap((docs: any) => {
        const documentsList = Array.isArray(docs) ? docs : [];
        if (documentsList.length > 0) {
          // Retourne le document le plus récent ou correspondant au reçu
          return [documentsList[0]];
        }
        // Si le document n'est pas encore généré par le thread async, on déclenche une erreur pour forcer le retry
        return throwError(() => new Error('RECU_EN_COURS'));
      }),
      retry({
        count: 4,          // 4 essais au total
        delay: 1500        // Attente de 1.5 seconde entre chaque essai
      })
    );
  }
}