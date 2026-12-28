import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvenantResponse, ContentieuxResponse } from '../../../api-services/models';
import { JuridiqueManagerService } from '../juridique-manager.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-suivi-juridique',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './suivi-juridique.component.html'
})
export class SuiviJuridiqueComponent implements OnInit {
  @Input() dossierId!: string;
  @Output() dossierUpdated = new EventEmitter<void>(); // 👈 Événement émis vers le parent

  private juridiqueService = inject(JuridiqueManagerService);
  private fb = inject(FormBuilder);

  avenants = signal<AvenantResponse[]>([]);
  contentieux = signal<ContentieuxResponse[]>([]);
  loading = signal<boolean>(false);
  activeTab = signal<'avenants' | 'contentieux'>('avenants');

  selectedAvenantType = signal<string>('REVISION_DUREE');

  avenantForm: FormGroup = this.fb.group({
    typeAvenant: ['REVISION_DUREE', Validators.required],
    ancienneValeur: [''],
    nouvelleValeur: ['', Validators.required],
    motif: ['', Validators.required],
    dateEffet: ['', Validators.required]
  });

  contentieuxForm: FormGroup = this.fb.group({
    typeContentieux: ['RAPPEL_RETARD', Validators.required],
    dateEmission: [new Date().toISOString().split('T')[0], Validators.required],
    echeancePaiement: [''],
    detailsRelance: ['']
  });

  ngOnInit(): void {
    if (this.dossierId) {
      this.loadData();
    }

    this.avenantForm.get('typeAvenant')?.valueChanges.subscribe((type) => {
      this.selectedAvenantType.set(type);
      this.avenantForm.patchValue({ nouvelleValeur: '', ancienneValeur: '' }, { emitEvent: false });
    });
  }

  loadData(): void {
    this.loading.set(true);
    
    this.juridiqueService.getAvenantsByDossier(this.dossierId).subscribe({
      next: (res: AvenantResponse[]) => this.avenants.set(res || []),
      error: (err: HttpErrorResponse) => console.error("Erreur chargement avenants", err)
    });

    this.juridiqueService.getContentieuxByDossier(this.dossierId).subscribe({
      next: (res: ContentieuxResponse[]) => {
        this.contentieux.set(res || []);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error("Erreur chargement contentieux", err);
        this.loading.set(false);
      }
    });
  }

  onSubmitAvenant(): void {
    if (this.avenantForm.invalid) return;

    const payload = {
      dossierId: this.dossierId,
      ...this.avenantForm.value
    };

    this.juridiqueService.createAvenant(payload).subscribe({
      next: () => {
        this.avenantForm.reset({ typeAvenant: 'REVISION_DUREE' });
        this.loadData();
        this.dossierUpdated.emit(); // Actualise le parent si besoin lors de l'avenant
      },
      error: (err: HttpErrorResponse) => alert("Erreur lors de la création de l'avenant : " + ((err.error as any)?.message || ''))
    });
  }

  onSubmitContentieux(): void {
    if (this.contentieuxForm.invalid) return;

    const payload = {
      dossierId: this.dossierId,
      ...this.contentieuxForm.value
    };

    this.juridiqueService.createContentieux(payload).subscribe({
      next: () => {
        this.contentieuxForm.reset({ 
          typeContentieux: 'RAPPEL_RETARD', 
          dateEmission: new Date().toISOString().split('T')[0] 
        });
        this.loadData();
        this.dossierUpdated.emit(); // Notifie le changement de statut (ex: passage en SUSPENDU)
      },
      error: (err: HttpErrorResponse) => alert("Erreur lors de l'enregistrement de la mise en demeure : " + ((err.error as any)?.message || ''))
    });
  }

  telechargerNoticeContentieux(contentieuxId: string): void {
    this.juridiqueService.downloadNoticeContentieuxPdf(contentieuxId).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Notice_Mise_En_Demeure_${contentieuxId}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err: HttpErrorResponse) => {
        console.error("Erreur génération notice", err);
        alert("Impossible de générer le document PDF de la mise en demeure.");
      }
    });
  }

  leverSuspension(nouveauStatut: string = 'EN_COURS_DE_PAIEMENT'): void {
    if (nouveauStatut === 'EN_COURS_DE_PAIEMENT') {
      this.juridiqueService.reactiverDossier(this.dossierId).subscribe({
        next: () => {
          alert("Le dossier a été réactivé (suspension levée) avec succès.");
          this.loadData();
          this.dossierUpdated.emit(); // 👈 Actualisation automatique du parent
        },
        error: (err: HttpErrorResponse) => {
          alert("Erreur lors de la réactivation : " + ((err.error as any)?.message || 'Erreur inconnue'));
        }
      });
    } else {
      const motif = prompt("Veuillez saisir le motif de la suspension / modification du dossier :");
      if (!motif) return;

      this.juridiqueService.suspendreDossier(this.dossierId, motif).subscribe({
        next: () => {
          alert("Le statut du dossier a été mis à jour avec succès.");
          this.loadData();
          this.dossierUpdated.emit(); // 👈 Actualisation automatique du parent
        },
        error: (err: HttpErrorResponse) => {
          alert("Erreur lors de la mise à jour du statut : " + ((err.error as any)?.message || 'Erreur inconnue'));
        }
      });
    }
  }

  marquerContentieuxResolu(contentieuxId: string): void {
    this.juridiqueService.resoudreContentieux(contentieuxId).subscribe({
      next: () => {
        alert("Le contentieux a été marqué comme résolu.");
        this.loadData();
        this.dossierUpdated.emit(); // 👈 Actualisation automatique du parent
      },
      error: (err: HttpErrorResponse) => {
        alert("Erreur lors de la résolution du contentieux : " + ((err.error as any)?.message || ''));
      }
    });
  }
}