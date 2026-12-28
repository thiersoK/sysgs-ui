import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { SouscripteursService } from '../../../api-services/services';
import { SouscripteurResponse, DocumentResponse } from '../../../api-services/models';

@Component({
  selector: 'app-souscripteur-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './souscripteur-detail.component.html'
})
export class SouscripteurDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private souscripteursService = inject(SouscripteursService);
  private http = inject(HttpClient);

  souscripteur = signal<SouscripteurResponse | null>(null);
  documents = signal<DocumentResponse[]>([]);
  loading = signal<boolean>(true);
  uploading = signal<boolean>(false);
  errorMessage = signal<string>('');

  private currentId: string | null = null;

  ngOnInit(): void {
    this.currentId = this.route.snapshot.paramMap.get('id');
    if (this.currentId) {
      this.loadSouscripteurData(this.currentId);
    } else {
      this.errorMessage.set("Identifiant du souscripteur manquant dans l'URL.");
      this.loading.set(false);
    }
  }

  loadSouscripteurData(id: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    
    // 1. Récupération des détails du souscripteur
    this.souscripteursService.getSouscripteurById({ id }).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const data = jsonRes?.data || jsonRes;
        if (data) {
          this.souscripteur.set(data);
        } else {
          this.errorMessage.set("Souscripteur introuvable.");
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement détail souscripteur :', err);
        this.errorMessage.set(err.error?.message || "Impossible de charger la fiche du souscripteur.");
        this.loading.set(false);
      }
    });

    // 2. Récupération des pièces jointes / documents associés
    this.fetchDocuments(id);
  }

  fetchDocuments(id: string): void {
    this.http.get<any>(`/api/v1/documents/entity/SOUSCRIPTEUR/${id}`).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const docsData = jsonRes?.data || jsonRes;
        if (Array.isArray(docsData)) {
          this.documents.set(docsData);
        } else {
          this.documents.set([]);
        }
      },
      error: (err) => {
        console.warn("Aucun document associé ou erreur de chargement :", err);
        this.documents.set([]);
      }
    });
  }

  // Méthode pour enregistrer/téléverser un nouveau document (Conforme OpenAPI)
  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (!file || !this.currentId) return;

    this.uploading.set(true);
    const formData = new FormData();
    formData.append('file', file);

    this.http.post<any>(`/api/v1/documents/upload?entityType=SOUSCRIPTEUR&entityId=${this.currentId}`, formData).subscribe({
      next: (res) => {
        this.uploading.set(false);
        // Rafraîchir la liste des documents après un enregistrement réussi
        if (this.currentId) {
          this.fetchDocuments(this.currentId);
        }
        // Réinitialiser l'input file
        event.target.value = '';
      },
      error: (err) => {
        console.error("Erreur lors du téléversement du document :", err);
        alert("Impossible d'enregistrer le document.");
        this.uploading.set(false);
        event.target.value = '';
      }
    });
  }

  downloadDocument(docId: string, fileName: string): void {
    this.http.get(`/api/v1/documents/${docId}/download`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => alert("Erreur lors du téléchargement du document.")
    });
  }
}