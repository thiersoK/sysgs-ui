import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError } from 'rxjs';

import {
  GestionDesEncaissementsService,
  GestionDesComptesDeLaFondationService,
  GestionDesEcheanciersService,
  GestionDesImputationsService,
  RapportsEtExportsService,
  ModuleBGestionDesSouscriptionsEtContratsService
} from '../../../api-services/services';

import {
  PaiementResponse,
  PaiementRequest,
  CompteFondationResponse,
  PaymentInstallment,
  PaymentAllocationResponse,
  DossierSouscriptionResponse
} from '../../../api-services/models';
import { DocumentsService } from '../../documents/documents.service';

@Component({
  selector: 'app-paiements',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './paiements.component.html',
  styleUrls: ['./paiements.component.css']
})
export class PaiementsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private encaissementsService = inject(GestionDesEncaissementsService);
  private comptesService = inject(GestionDesComptesDeLaFondationService);
  private echeanciersService = inject(GestionDesEcheanciersService);
  private imputationsService = inject(GestionDesImputationsService);
  private reportsService = inject(RapportsEtExportsService);
  private dossierService = inject(ModuleBGestionDesSouscriptionsEtContratsService);
  private documentsService = inject(DocumentsService);

  // Signals réactifs pour l'état du composant
  comptes = signal<CompteFondationResponse[]>([]);
  echeances = signal<PaymentInstallment[]>([]);
  historiquePaiements = signal<PaiementResponse[]>([]);
  paiementSelectionne = signal<PaiementResponse | null>(null);
  imputationsDetails = signal<PaymentAllocationResponse[]>([]);

  // Numéro de dossier courant et son statut métier
  currentNumeroDossier = signal<string | null>(null);
  dossierStatutCourant = signal<string | null>(null);

  loadingComptes = signal<boolean>(false);
  loadingEcheances = signal<boolean>(false);
  loadingHistorique = signal<boolean>(false);
  submitting = signal<boolean>(false);
  exportingExcel = signal<boolean>(false);

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // Formulaire conforme au schéma PaiementRequest
  paiementForm: FormGroup = this.fb.group({
    numeroDossier: ['', [Validators.required]],
    compteDestinataireId: ['', [Validators.required]],
    montant: [null, [Validators.required, Validators.min(1)]],
    modePaiement: ['ESPECES', [Validators.required]],
    datePaiement: [new Date().toISOString().substring(0, 16), [Validators.required]],
    motif: ['Acompte / Règlement mensuel']
  });

  soldeRestantTotal = computed(() => {
    return this.echeances().reduce((acc, ech) => acc + (ech.montantRestant || 0), 0);
  });

  // Règle métier : Déverrouillage si le dossier est 'SOLDE' ou si l'échéancier a un solde restant de 0
  soldeEstTotalementPaye = computed(() => {
    const estSoldeParStatut = this.dossierStatutCourant() === 'SOLDE';
    const estSoldeParEcheancier = this.echeances().length > 0 && this.soldeRestantTotal() === 0;
    return estSoldeParStatut || estSoldeParEcheancier;
  });

  ngOnInit(): void {
    this.chargerComptesActifs();
  }

  chargerComptesActifs(): void {
    this.loadingComptes.set(true);
    this.comptesService.getComptesActifs().subscribe({
      next: async (res: any) => {
        let data = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { data = JSON.parse(text); } catch (e) {}
        }
        const listeComptes = data?.data || data;
        if (Array.isArray(listeComptes)) {
          this.comptes.set(listeComptes);
        }
        this.loadingComptes.set(false);
      },
      error: (err: any) => {
        this.errorMessage.set(err.error?.message || "Impossible de charger les comptes de la Fondation.");
        this.loadingComptes.set(false);
      }
    });
  }

  /**
   * Charge l'historique, l'échéancier et le statut du dossier.
   */
  chargerDonneesDossier(): void {
    const numeroDossier = this.paiementForm.get('numeroDossier')?.value;
    if (!numeroDossier || numeroDossier.trim() === '') return;

    const formattedNumero = numeroDossier.trim().toUpperCase();
    this.paiementForm.patchValue({ numeroDossier: formattedNumero }, { emitEvent: false });
    this.currentNumeroDossier.set(formattedNumero);
    this.errorMessage.set(null);

    this.loadingEcheances.set(true);
    this.loadingHistorique.set(true);

    // 1. Charger l'historique des paiements : GET /api/v1/paiements/dossier/{numeroDossier}
    this.encaissementsService.getPaiementsByDossier({ numeroDossier: formattedNumero }).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const list = jsonRes?.data || jsonRes;
        if (Array.isArray(list)) {
          this.historiquePaiements.set(list);
        }
        this.loadingHistorique.set(false);
      },
      error: () => {
        this.historiquePaiements.set([]);
        this.loadingHistorique.set(false);
      }
    });

    // 2. Charger l'échéancier directement avec numeroDossier : GET /api/v1/contrats/{numeroDossier}/echeancier
    this.rechercherEcheancierDossier(formattedNumero);

    // 3. Récupérer le statut du dossier via la liste des souscriptions
    this.dossierService.getAllDossiers({ page: 0, size: 200 }).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const pageData = jsonRes?.data || jsonRes;
        const dossiersList: DossierSouscriptionResponse[] = pageData?.content || [];

        const dossierTrouve = dossiersList.find(
          d => d.numeroDossier && d.numeroDossier.trim().toUpperCase() === formattedNumero
        );

        if (dossierTrouve) {
          this.dossierStatutCourant.set(dossierTrouve.status || null);
        } else {
          this.dossierStatutCourant.set(null);
        }
      },
      error: (err: any) => {
        console.error("Erreur lors de la récupération des dossiers :", err);
        this.dossierStatutCourant.set(null);
      }
    });
  }

  /**
   * Consulter l'échéancier d'un dossier par son numéro textuel
   * Endpoint: GET /api/v1/contrats/{numeroDossier}/echeancier
   */
  rechercherEcheancierDossier(numeroDossier: string): void {
    this.echeanciersService.getEcheancier({ numeroDossier }).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const data = jsonRes?.data || jsonRes;
        if (Array.isArray(data)) {
          this.echeances.set(data);
        }
        this.loadingEcheances.set(false);
      },
      error: () => {
        this.echeances.set([]);
        this.loadingEcheances.set(false);
      }
    });
  }

  /**
   * Enregistrer un nouvel encaissement
   * Endpoint: POST /api/v1/paiements
   */
  enregistrerEncaissement(): void {
    if (this.paiementForm.invalid) {
      this.paiementForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValues = this.paiementForm.value;

    const request: PaiementRequest = {
      numeroDossier: formValues.numeroDossier,
      compteDestinataireId: formValues.compteDestinataireId,
      montant: formValues.montant,
      modePaiement: formValues.modePaiement,
      datePaiement: new Date(formValues.datePaiement).toISOString(),
      motif: formValues.motif
    };

    this.encaissementsService.enregistrerPaiement({ body: request }).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const data: PaiementResponse = jsonRes?.data || jsonRes;

        this.paiementSelectionne.set(data);
        this.successMessage.set(`Encaissement de ${data.montant} validé avec succès (Reçu N° ${data.referenceRecu}).`);
        this.submitting.set(false);

        if (data.id) {
          this.imprimerRecuDirectement(data.id);
          this.chargerImputations(data.id);
        }

        this.chargerDonneesDossier();
        this.paiementForm.patchValue({ montant: null });
      },
      error: (err: any) => {
        this.errorMessage.set(err.error?.message || "Échec de l'enregistrement du paiement.");
        this.submitting.set(false);
      }
    });
  }

  imprimerRecuDirectement(paiementId?: string): void {
    const id = paiementId || this.paiementSelectionne()?.id;
    if (!id) return;

    const popup = window.open('', '_blank', 'noopener,noreferrer');

    this.encaissementsService.telechargerRecuPdfDirect({ id }).subscribe({
      next: (res: any) => {
        const blob = res instanceof Blob ? res : new Blob([res], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        if (popup && !popup.closed) {
          popup.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
      },
      error: (err: any) => {
        popup?.close();
        console.error("Erreur téléchargement reçu PDF :", err);
        alert(err.error?.message || "Impossible de générer le reçu PDF.");
      }
    });
  }

  consulterRecuSupabaseS3(paiementId?: string): void {
    const id = paiementId || this.paiementSelectionne()?.id;
    if (!id) return;

    const popup = window.open('', '_blank', 'noopener,noreferrer');

    this.encaissementsService.recupererRecuSupabaseS3({ id }).subscribe({
      next: (res: any) => {
        const blob = res instanceof Blob ? res : new Blob([res], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        if (popup && !popup.closed) {
          popup.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
      },
      error: (err: any) => {
        popup?.close();
        console.error("Erreur récupération S3 :", err);
        alert(err.error?.message || "Le reçu stocké sur le cloud S3 n'est pas disponible.");
      }
    });
  }

  consulterDetailPaiement(paiement: PaiementResponse): void {
    if (paiement && paiement.id) {
      this.paiementSelectionne.set(paiement);
      this.chargerImputations(paiement.id);
    }
  }

  annulerPaiement(paiementId: string): void {
    const motif = prompt("Saisissez obligatoirement le motif de la contrepassation :");
    if (!motif || motif.trim() === '') {
      alert("Le motif d'annulation est obligatoire.");
      return;
    }

    this.encaissementsService.annulerPaiement({ id: paiementId, motif }).subscribe({
      next: () => {
        alert("Paiement annulé avec succès.");
        this.chargerDonneesDossier();
        this.paiementSelectionne.set(null);
        this.imputationsDetails.set([]);
      },
      error: (err: any) => alert(err.error?.message || "Erreur lors de l'annulation du paiement.")
    });
  }

  chargerImputations(paiementId: string): void {
    this.imputationsService.getAllocationsByPaiement({ paiementId }).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const data = jsonRes?.data || jsonRes;
        if (Array.isArray(data)) {
          this.imputationsDetails.set(data);
        }
      },
      error: (err: any) => {
        console.error("Erreur lors de la récupération des imputations :", err);
        this.imputationsDetails.set([]);
      }
    });
  }

  /**
   * Télécharge et ouvre automatiquement l'attestation de paiement complet
   * Endpoint: GET /api/v1/documents/contrats/{numeroDossier}/attestation-paiement
   */
  imprimerAttestationPaiementComplet(): void {
    const numeroDossier = this.currentNumeroDossier() || this.paiementForm.get('numeroDossier')?.value;

    if (!numeroDossier) {
      alert("Veuillez d'abord charger un dossier valide pour imprimer l'attestation.");
      return;
    }

    if (!this.soldeEstTotalementPaye()) {
      alert("Garde-fou applicatif : L'attestation de paiement complet exige que le solde restant dû soit totalement soldé (0).");
      return;
    }

    const formattedNumero = numeroDossier.trim().toUpperCase();
    const soldeRestant = this.soldeEstTotalementPaye() ? 0 : this.soldeRestantTotal();
    const popup = window.open('', '_blank', 'noopener,noreferrer');

    this.documentsService
      .openAndDownloadPdf(
        this.documentsService.downloadAttestationPaiementComplet(formattedNumero, soldeRestant),
        `Attestation_Paiement_Complet_${formattedNumero}.pdf`,
        { saveLocally: true, popupRef: popup }
      )
      .pipe(
        catchError((err) => this.documentsService.extractBlobErrorMessage(err))
      )
      .subscribe({
        error: (err: Error) => {
          popup?.close();
          console.error("Erreur de téléchargement :", err);
          alert(err.message || "Impossible de générer l'attestation de paiement complet. Vérifiez que le dossier est bien soldé.");
        }
      });
  }

  exporterBalanceAgeeExcel(): void {
    this.exportingExcel.set(true);
    this.reportsService.exportRecouvrementExcel().subscribe({
      next: (res: any) => {
        const blob = res instanceof Blob ? res : new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Balance_Agee_${new Date().toISOString().substring(0, 10)}.xlsx`;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
        this.exportingExcel.set(false);
      },
      error: (err: any) => {
        console.error("Erreur export Excel :", err);
        alert(err.error?.message || "Erreur lors de l'exportation de la balance âgée.");
        this.exportingExcel.set(false);
      }
    });
  }
}