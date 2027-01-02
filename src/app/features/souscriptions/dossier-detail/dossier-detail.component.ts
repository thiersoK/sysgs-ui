import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { DossierSouscriptionResponse, PaymentInstallment } from '../../../api-services/models';
import { SuiviJuridiqueComponent } from '../suivi-juridique/suivi-juridique.component';
import { environment } from '../../../../environments/environment';
import { buildApiV1Endpoint } from '../../../core/utils/api-url.util';

@Component({
  selector: 'app-dossier-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, SuiviJuridiqueComponent],
  templateUrl: './dossier-detail.component.html'
})
export class DossierDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);

  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';
  private readonly souscriptionsUrl = buildApiV1Endpoint('souscriptions', this.apiBaseUrl);
  private readonly contratsUrl = buildApiV1Endpoint('contrats', this.apiBaseUrl);
  private readonly documentsUrl = buildApiV1Endpoint('documents', this.apiBaseUrl);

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
    } else {
      this.loading.set(false);
      this.errorMessage.set('Identifiant du dossier manquant.');
    }
  }

  private async unwrapPayload<T>(res: unknown): Promise<T | null> {
    let jsonRes: unknown = res;
    if (res instanceof Blob) {
      const text = await res.text();
      try {
        jsonRes = JSON.parse(text);
      } catch {
        return null;
      }
    }
    const obj = jsonRes as { data?: T } | null;
    return (obj && 'data' in obj && obj.data !== undefined ? obj.data : jsonRes) as T | null;
  }

  loadDossierData(id: string): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.http.get<unknown>(`${this.souscriptionsUrl}/${id}`).subscribe({
      next: async (res) => {
        const data = await this.unwrapPayload<DossierSouscriptionResponse>(res);
        this.dossier.set(data);
        this.loading.set(false);

        if (data?.numeroDossier) {
          this.loadEcheancier(data.numeroDossier);
        }
      },
      error: () => {
        this.errorMessage.set('Erreur lors de la récupération du dossier.');
        this.loading.set(false);
      }
    });
  }

  loadEcheancier(numeroDossier: string): void {
    this.http.get<unknown>(`${this.contratsUrl}/${numeroDossier}/echeancier`).subscribe({
      next: async (res) => {
        const list = await this.unwrapPayload<PaymentInstallment[]>(res);
        if (Array.isArray(list)) {
          this.echeancier.set(list);
        }
      }
    });
  }

  validateContract(): void {
    if (!this.dossierId || !confirm('Confirmez-vous la validation définitive de ce dossier de souscription ?')) return;

    this.http.put<unknown>(`${this.souscriptionsUrl}/${this.dossierId}/validate`, {}).subscribe({
      next: () => this.loadDossierData(this.dossierId!),
      error: (err: { error?: { message?: string } }) =>
        alert(err?.error?.message || 'Erreur de validation.')
    });
  }

  suspendDossier(): void {
    const motif = prompt('Veuillez saisir le motif de la suspension du dossier :');
    if (!motif || !this.dossierId) return;

    const params = new HttpParams().set('motif', motif);
    this.http.put<unknown>(`${this.souscriptionsUrl}/${this.dossierId}/suspend`, null, { params }).subscribe({
      next: () => {
        alert('Le dossier a été suspendu avec succès.');
        this.loadDossierData(this.dossierId!);
      },
      error: (err: { error?: { message?: string } }) =>
        alert(err?.error?.message || 'Erreur lors de la suspension du dossier.')
    });
  }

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

  loadDossiersCiblesDisponibles(): void {
    const current = this.dossier();
    if (!current?.souscripteurId) return;

    const params = new HttpParams().set('size', '200');
    this.http.get<unknown>(this.souscriptionsUrl, { params }).subscribe({
      next: async (res) => {
        const pageData = await this.unwrapPayload<{ content?: DossierSouscriptionResponse[] } | DossierSouscriptionResponse[]>(res);
        const list: DossierSouscriptionResponse[] = Array.isArray(pageData)
          ? pageData
          : pageData?.content ?? [];

        const filtered = list.filter(
          (d) =>
            d.souscripteurId === current.souscripteurId &&
            d.id !== current.id &&
            d.status !== 'ANNULE' &&
            d.status !== 'SOLDE'
        );
        this.dossiersCibles.set(filtered);
      },
      error: (err) => {
        console.error('Erreur lors du chargement des dossiers cibles :', err);
      }
    });
  }

  confirmCancel(): void {
    const motif = this.cancelMotif().trim();
    const modeRegul = this.selectedModeRegul();

    if (!motif) {
      alert("Veuillez obligatoirement saisir un motif d'annulation.");
      return;
    }
    if (!modeRegul) {
      alert('Veuillez sélectionner un mode de régulation financière.');
      return;
    }
    if (modeRegul === 'TRANSFERT' && !this.selectedDossierCibleId()) {
      alert('Veuillez sélectionner un dossier cible pour le transfert des fonds.');
      return;
    }
    if (!this.dossierId) return;

    let params = new HttpParams()
      .set('motif', motif)
      .set('modeRegul', modeRegul);

    if (modeRegul === 'TRANSFERT') {
      params = params.set('dossierCibleId', this.selectedDossierCibleId());
    }

    this.http.put<unknown>(`${this.souscriptionsUrl}/${this.dossierId}/cancel`, null, { params }).subscribe({
      next: () => {
        this.closeCancelModal();
        alert('Le dossier a été annulé et régularisé avec succès.');
        this.loadDossierData(this.dossierId!);
      },
      error: (err: { error?: { message?: string } }) =>
        alert(err?.error?.message || "Erreur lors de l'annulation du dossier.")
    });
  }

  generateMonthlySchedule(): void {
    const numeroDossier = this.dossier()?.numeroDossier;
    if (!numeroDossier) return;
    const mois = this.dossier()?.dureePrevueMois || 12;

    const params = new HttpParams().set('nombreMois', String(mois));
    this.http.post<unknown>(`${this.contratsUrl}/${numeroDossier}/echeancier/mensuel`, {}, { params }).subscribe({
      next: () => this.loadEcheancier(numeroDossier),
      error: () => alert("Erreur lors de la génération de l'échéancier.")
    });
  }

  downloadFiche(): void {
    const numeroDossier = this.dossier()?.numeroDossier;
    if (!numeroDossier) return;
    this.downloadPdf(
      `${this.documentsUrl}/souscription/${numeroDossier}/fiche`,
      `Fiche_Souscription_${numeroDossier}.pdf`
    );
  }

  downloadReleve(): void {
    const numeroDossier = this.dossier()?.numeroDossier;
    if (!numeroDossier) return;
    this.downloadPdf(
      `${this.documentsUrl}/contrats/${numeroDossier}/releve`,
      `Releve_Compte_${numeroDossier}.pdf`
    );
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
      error: () => alert('Erreur lors du téléchargement du document PDF.')
    });
  }

  reactivateDossier(): void {
    if (!this.dossierId || !confirm('Confirmez-vous la réactivation de ce dossier de souscription ?')) return;

    this.http.put<unknown>(`${this.souscriptionsUrl}/${this.dossierId}/reactivate`, {}).subscribe({
      next: () => {
        alert('Le dossier a été réactivé avec succès.');
        this.loadDossierData(this.dossierId!);
      },
      error: (err: { error?: { message?: string } }) =>
        alert(err?.error?.message || 'Erreur lors de la réactivation du dossier.')
    });
  }
}