// import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
// import { RecouvrementService } from '../recouvrement.service';
// import { ContentieuxResponse, PaiementResponse, PaymentInstallment, CompteFondationResponse } from '../../../api-services/models';

// @Component({
//   selector: 'app-recouvrement',
//   standalone: true,
//   imports: [CommonModule, ReactiveFormsModule, FormsModule],
//   templateUrl: './recouvrement.component.html',
//   styleUrl: './recouvrement.component.css',
//   changeDetection: ChangeDetectionStrategy.OnPush
// })
// export class RecouvrementComponent implements OnInit {
//   private recouvrementService = inject(RecouvrementService);
//   private fb = inject(FormBuilder);

//   // Signals réactifs
//   readonly paiements = signal<PaiementResponse[]>([]);
//   readonly echeancier = signal<PaymentInstallment[]>([]);
//   readonly contentieuxList = signal<ContentieuxResponse[]>([]);
//   readonly balanceAgee = signal<Record<string, number>>({});
//   readonly comptes = signal<CompteFondationResponse[]>([]);
//   readonly loading = signal<boolean>(false);

//   numeroDossierRecherche = '';
//   showPaiementModal = false;
//   showContentieuxModal = false;

//   paiementForm: FormGroup = this.fb.group({
//     numeroDossier: ['', [Validators.required]],
//     compteDestinataireId: ['', [Validators.required]],
//     montant: [0, [Validators.required, Validators.min(1)]],
//     // Fixé à la date et heure courantes (format ISO complet requis pour date-time)
//     datePaiement: [new Date().toISOString(), [Validators.required]],
//     modePaiement: ['ESPECES', [Validators.required]],
//     motif: ['Règlement mensualité échéance']
//   });

//   contentieuxForm: FormGroup = this.fb.group({
//     dossierId: ['', [Validators.required]],
//     typeContentieux: ['RAPPEL_30_JOURS', [Validators.required]],
//     dateEmission: [new Date().toISOString().substring(0, 10), [Validators.required]],
//     echeancePaiement: ['', [Validators.required]],
//     detailsRelance: ['', [Validators.required]]
//   });

//   ngOnInit() {
//     this.loadBalanceAgee();
//     this.loadComptesActifs();
//   }

//   loadBalanceAgee() {
//     this.recouvrementService.getBalanceAgee().subscribe({
//       next: (res) => {
//         this.balanceAgee.set(res.data || {});
//       }
//     });
//   }

//   loadComptesActifs() {
//     this.recouvrementService.getComptesActifs().subscribe({
//       next: (res) => {
//         this.comptes.set(res || []);
//       }
//     });
//   }

//   rechercherDossier(numeroDossier: string) {
//     if (!numeroDossier) return;
//     this.loading.set(true);

//     this.recouvrementService.getPaiementsByDossier(numeroDossier).subscribe({
//       next: (res) => {
//         this.paiements.set(res.data || []);
//         this.loading.set(false);
//       },
//       error: () => this.loading.set(false)
//     });

//     this.recouvrementService.getEcheancier(numeroDossier).subscribe({
//       next: (res) => {
//         this.echeancier.set(res.data || []);
//       }
//     });
//   }

//   openPaiementModal() {
//     this.paiementForm.reset({
//       datePaiement: new Date().toISOString(), // Actualisation de l'heure exacte à l'ouverture
//       modePaiement: 'ESPECES',
//       montant: 0,
//       motif: 'Règlement mensualité échéance'
//     });
//     this.showPaiementModal = true;
//   }

//   closePaiementModal() {
//     this.showPaiementModal = false;
//   }

//   enregistrerEncaissement() {
//     if (this.paiementForm.invalid) return;

//     const payload = this.paiementForm.value;
//     this.recouvrementService.enregistrerPaiement(payload).subscribe({
//       next: (res) => {
//         alert(`Encaissement enregistré avec succès. Reçu N°: ${res.data?.referenceRecu}`);
//         this.closePaiementModal();
//         if (payload.numeroDossier) {
//           this.rechercherDossier(payload.numeroDossier);
//         }
//         this.loadBalanceAgee();
//       },
//       error: (err) => {
//         alert('Erreur lors de l’encaissement : ' + (err.error?.message || 'Erreur serveur'));
//       }
//     });
//   }

//   annulerPaiement(paiement: PaiementResponse) {
//     if (!paiement.id) return;
//     const motif = prompt('Veuillez entrer le motif de la contrepassation/annulation de ce paiement :');
//     if (!motif) return;

//     this.recouvrementService.annulerPaiement(paiement.id, motif).subscribe({
//       next: () => {
//         alert('Paiement annulé et contrepassé avec succès.');
//         if (paiement.referenceDossier) {
//           this.rechercherDossier(paiement.referenceDossier);
//         }
//         this.loadBalanceAgee();
//       },
//       error: () => alert('Erreur lors de l’annulation du paiement.')
//     });
//   }

//   telechargerRecu(id: string) {
//     this.recouvrementService.telechargerRecuPdf(id).subscribe({
//       next: (blob) => {
//         const url = window.URL.createObjectURL(blob);
//         const link = document.createElement('a');
//         link.href = url;
//         link.download = `Recu_Paiement_${id}.pdf`;
//         link.click();
//       },
//       error: () => alert('Impossible de télécharger le reçu PDF.')
//     });
//   }
// }

import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RecouvrementService } from '../recouvrement.service';
import { ContentieuxResponse, PaiementResponse, PaymentInstallment, CompteFondationResponse } from '../../../api-services/models';

@Component({
  selector: 'app-recouvrement',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './recouvrement.component.html',
  styleUrl: './recouvrement.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RecouvrementComponent implements OnInit {
  private recouvrementService = inject(RecouvrementService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  // Signals réactifs
  readonly paiements = signal<PaiementResponse[]>([]);
  readonly echeancier = signal<PaymentInstallment[]>([]);
  readonly contentieuxList = signal<ContentieuxResponse[]>([]);
  readonly balanceAgee = signal<Record<string, number>>({});
  readonly comptes = signal<CompteFondationResponse[]>([]);
  readonly loading = signal<boolean>(false);
  readonly submittingPaiement = signal<boolean>(false);

  numeroDossierRecherche = '';
  showPaiementModal = false;
  showContentieuxModal = false;

  paiementForm: FormGroup = this.fb.group({
    numeroDossier: ['', [Validators.required]],
    compteDestinataireId: ['', [Validators.required]],
    montant: [0, [Validators.required, Validators.min(1)]],
    datePaiement: [new Date().toISOString(), [Validators.required]],
    modePaiement: ['ESPECES', [Validators.required]],
    motif: ['Règlement mensualité échéance']
  });

  contentieuxForm: FormGroup = this.fb.group({
    dossierId: ['', [Validators.required]],
    typeContentieux: ['RAPPEL_30_JOURS', [Validators.required]],
    dateEmission: [new Date().toISOString().substring(0, 10), [Validators.required]],
    echeancePaiement: ['', [Validators.required]],
    detailsRelance: ['', [Validators.required]]
  });

  ngOnInit() {
    this.loadBalanceAgee();
    this.loadComptesActifs();
  }

  loadBalanceAgee() {
    this.recouvrementService.getBalanceAgee().subscribe({
      next: (res) => {
        this.balanceAgee.set(res.data || {});
      }
    });
  }

  loadComptesActifs() {
    this.recouvrementService.getComptesActifs().subscribe({
      next: (res) => {
        this.comptes.set(res || []);
      }
    });
  }

  rechercherDossier(numeroDossier: string) {
    if (!numeroDossier) return;
    this.loading.set(true);

    this.recouvrementService.getPaiementsByDossier(numeroDossier).subscribe({
      next: (res) => {
        this.paiements.set(res.data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    this.recouvrementService.getEcheancier(numeroDossier).subscribe({
      next: (res) => {
        this.echeancier.set(res.data || []);
      }
    });
  }

  openPaiementModal() {
    this.submittingPaiement.set(false);
    this.paiementForm.reset({
      numeroDossier: this.numeroDossierRecherche || '',
      datePaiement: new Date().toISOString(),
      modePaiement: 'ESPECES',
      montant: 0,
      motif: 'Règlement mensualité échéance'
    });
    this.showPaiementModal = true;
  }

  closePaiementModal() {
    this.showPaiementModal = false;
    this.submittingPaiement.set(false);
  }

  enregistrerEncaissement() {
    if (this.paiementForm.invalid || this.submittingPaiement()) return;

    // Désactivation immédiate du bouton dès le clic
    this.submittingPaiement.set(true);

    const payload = {
      ...this.paiementForm.value,
      datePaiement: new Date().toISOString()
    };

    this.recouvrementService.enregistrerPaiement(payload).subscribe({
      next: (res) => {
        alert(`Encaissement enregistré avec succès. Reçu N°: ${res.data?.referenceRecu}`);

        // Exécuté après validation de la boîte de dialogue
        this.closePaiementModal();
        if (payload.numeroDossier) {
          this.numeroDossierRecherche = payload.numeroDossier;
          this.rechercherDossier(payload.numeroDossier);
        }
        this.loadBalanceAgee();

        if (!this.router.url.startsWith('/recouvrement')) {
          this.router.navigate(['/recouvrement']);
        }
      },
      error: (err) => {
        this.submittingPaiement.set(false);
        alert('Erreur lors de l’encaissement : ' + (err.error?.message || 'Erreur serveur'));
      }
    });
  }

  annulerPaiement(paiement: PaiementResponse) {
    if (!paiement.id) return;
    const motif = prompt('Veuillez entrer le motif de la contrepassation/annulation de ce paiement :');
    if (!motif) return;

    this.recouvrementService.annulerPaiement(paiement.id, motif).subscribe({
      next: () => {
        alert('Paiement annulé et contrepassé avec succès.');
        if (paiement.referenceDossier) {
          this.numeroDossierRecherche = paiement.referenceDossier;
          this.rechercherDossier(paiement.referenceDossier);
        }
        this.loadBalanceAgee();
      },
      error: () => alert('Erreur lors de l’annulation du paiement.')
    });
  }

  telechargerRecu(id: string) {
    this.recouvrementService.telechargerRecuPdf(id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Recu_Paiement_${id}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('Impossible de télécharger le reçu PDF.')
    });
  }
}