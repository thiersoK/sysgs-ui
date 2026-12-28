import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { DossierSouscriptionResponse, PaymentInstallment } from '../../../api-services/models';
import { SuiviJuridiqueComponent } from '../suivi-juridique/suivi-juridique.component';

@Component({
  selector: 'app-dossier-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, SuiviJuridiqueComponent],
  templateUrl: './dossier-detail.component.html'
})
export class DossierDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  dossier = signal<DossierSouscriptionResponse | null>(null);
  echeancier = signal<PaymentInstallment[]>([]);
  loading = signal<boolean>(true);
  errorMessage = signal<string>('');

  // --- États pour la modale d'annulation et de régulation ---
  showCancelModal = signal<boolean>(false);
  cancelMotif = signal<string>('');
  selectedModeRegul = signal<'TRANSFERT' | 'REMBOURSEMENT' | null>(null);
  selectedDossierCibleId = signal<string>('');
  dossiersCibles = signal<DossierSouscriptionResponse[]>([]);

  private dossierId: string | null = null;

  ngOnInit(): void {
    this.dossierId = this.route.snapshot.paramMap.get('id');
    if (this.dossierId) {
      this.loadDossierData(this.dossierId);
    }
  }

  loadDossierData(id: string): void {
    this.loading.set(true);

    this.http.get<any>(`/api/v1/souscriptions/${id}`).subscribe({
      next: async (res) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const data = jsonRes?.data || jsonRes;
        this.dossier.set(data);
        this.loading.set(false);

        if (data?.numeroDossier) {
          this.loadEcheancier(data.numeroDossier);
        }
      },
      error: () => {
        this.errorMessage.set("Erreur lors de la récupération du dossier.");
        this.loading.set(false);
      }
    });
  }

  loadEcheancier(numeroDossier: string): void {
    this.http.get<any>(`/api/v1/contrats/${numeroDossier}/echeancier`).subscribe({
      next: async (res) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const list = jsonRes?.data || jsonRes;
        if (Array.isArray(list)) this.echeancier.set(list);
      }
    });
  }

  validateContract(): void {
    if (!this.dossierId || !confirm("Confirmez-vous la validation définitive de ce dossier de souscription ?")) return;

    this.http.put<any>(`/api/v1/souscriptions/${this.dossierId}/validate`, {}).subscribe({
      next: () => this.loadDossierData(this.dossierId!),
      error: (err: any) => alert(err.error?.message || "Erreur de validation.")
    });
  }

  suspendDossier(): void {
    const motif = prompt("Veuillez saisir le motif de la suspension du dossier :");
    if (!motif || !this.dossierId) return;

    const params = new HttpParams().set('motif', motif);
    this.http.put<any>(`/api/v1/souscriptions/${this.dossierId}/suspend`, null, { params }).subscribe({
      next: () => {
        alert("Le dossier a été suspendu avec succès.");
        this.loadDossierData(this.dossierId!);
      },
      error: (err: any) => alert(err.error?.message || "Erreur lors de la suspension du dossier.")
    });
  }

  // Ouvre la modale et charge les dossiers cibles éligibles du même souscripteur
  openCancelModal(): void {
    this.cancelMotif.set('');
    this.selectedModeRegul.set(null);
    this.selectedDossierCibleId.set('');
    this.dossiersCibles.set([]);
    this.showCancelModal.set(true);
    this.loadDossiersCiblesDisponibles();
  }

  closeCancelModal(): void {
    this.showCancelModal.set(false);
  }

  // Récupère tous les dossiers pour filtrer ceux du même souscripteur (hors dossier courant)
  loadDossiersCiblesDisponibles(): void {
    const current = this.dossier();
    if (!current || !current.souscripteurId) return;

    this.http.get<any>(`/api/v1/souscriptions?size=200`).subscribe({
      next: async (res) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const pageData = jsonRes?.data || jsonRes;
        const list: DossierSouscriptionResponse[] = pageData?.content || [];

        // Filtrage : même souscripteur, pas le dossier actuel, et non annulé/soldé
        const filtered = list.filter(d => 
          d.souscripteurId === current.souscripteurId &&
          d.id !== current.id &&
          d.status !== 'ANNULE' &&
          d.status !== 'SOLDE'
        );
        this.dossiersCibles.set(filtered);
      },
      error: (err: any) => {
        console.error("Erreur lors du chargement des dossiers cibles :", err);
      }
    });
  }

  // Exécute l'appel API d'annulation avec les paramètres requis
  confirmCancel(): void {
    const motif = this.cancelMotif().trim();
    const modeRegul = this.selectedModeRegul();

    if (!motif) {
      alert("Veuillez obligatoirement saisir un motif d'annulation.");
      return;
    }
    if (!modeRegul) {
      alert("Veuillez sélectionner un mode de régulation financière.");
      return;
    }
    if (modeRegul === 'TRANSFERT' && !this.selectedDossierCibleId()) {
      alert("Veuillez sélectionner un dossier cible pour le transfert des fonds.");
      return;
    }
    if (!this.dossierId) return;

    let params = new HttpParams()
      .set('motif', motif)
      .set('modeRegul', modeRegul);

    if (modeRegul === 'TRANSFERT') {
      params = params.set('dossierCibleId', this.selectedDossierCibleId());
    }

    this.http.put<any>(`/api/v1/souscriptions/${this.dossierId}/cancel`, null, { params }).subscribe({
      next: () => {
        this.closeCancelModal();
        alert("Le dossier a été annulé et régularisé avec succès.");
        this.loadDossierData(this.dossierId!);
      },
      error: (err: any) => alert(err.error?.message || "Erreur lors de l'annulation du dossier.")
    });
  }

  generateMonthlySchedule(): void {
    const numeroDossier = this.dossier()?.numeroDossier;
    if (!numeroDossier) return;
    const mois = this.dossier()?.dureePrevueMois || 12;

    this.http.post<any>(`/api/v1/contrats/${numeroDossier}/echeancier/mensuel?nombreMois=${mois}`, {}).subscribe({
      next: () => this.loadEcheancier(numeroDossier),
      error: () => alert("Erreur lors de la génération de l'échéancier.")
    });
  }

  downloadFiche(): void {
    const numeroDossier = this.dossier()?.numeroDossier;
    if (!numeroDossier) return;
    this.downloadPdf(`/api/v1/documents/souscription/${numeroDossier}/fiche`, `Fiche_Souscription_${numeroDossier}.pdf`);
  }

  downloadReleve(): void {
    const numeroDossier = this.dossier()?.numeroDossier;
    if (!numeroDossier) return;
    this.downloadPdf(`/api/v1/documents/contrats/${numeroDossier}/releve`, `Releve_Compte_${numeroDossier}.pdf`);
  }

  private downloadPdf(url: string, fileName: string): void {
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = fileName;
        link.click();
        window.URL.revokeObjectURL(link.href);
      },
      error: () => alert("Erreur lors du téléchargement du document PDF.")
    });
  }

  reactivateDossier(): void {
    if (!this.dossierId || !confirm("Confirmez-vous la réactivation de ce dossier de souscription ?")) return;

    this.http.put<any>(`/api/v1/souscriptions/${this.dossierId}/reactivate`, {}).subscribe({
      next: () => {
        alert("Le dossier a été réactivé avec succès.");
        this.loadDossierData(this.dossierId!);
      },
      error: (err: any) => alert(err.error?.message || "Erreur lors de la réactivation du dossier.")
    });
  }
}