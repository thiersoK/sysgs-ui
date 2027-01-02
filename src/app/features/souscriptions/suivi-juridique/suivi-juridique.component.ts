import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';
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
  @Output() dossierUpdated = new EventEmitter<void>();

  private readonly juridiqueService = inject(JuridiqueManagerService);
  private readonly fb = inject(FormBuilder);

  avenants = signal<AvenantResponse[]>([]);
  contentieux = signal<ContentieuxResponse[]>([]);
  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);
  errorMessage = signal<string>('');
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
    dateEmission: [this.todayIso(), Validators.required],
    echeancePaiement: [''],
    detailsRelance: ['']
  });

  private todayIso(): string {
    return new Date().toISOString().split('T')[0];
  }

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
    if (!this.dossierId) return;

    this.loading.set(true);
    this.errorMessage.set('');

    forkJoin({
      avenants: this.juridiqueService.getAvenantsByDossier(this.dossierId),
      contentieux: this.juridiqueService.getContentieuxByDossier(this.dossierId)
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ avenants, contentieux }) => {
          this.avenants.set(avenants ?? []);
          this.contentieux.set(contentieux ?? []);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Erreur chargement suivi juridique', err);
          this.errorMessage.set(
            (err.error as { message?: string } | null)?.message ||
              'Impossible de charger les données juridiques du dossier.'
          );
        }
      });
  }

  onSubmitAvenant(): void {
    if (this.avenantForm.invalid || this.submitting()) {
      this.avenantForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const payload = {
      dossierId: this.dossierId,
      ...this.avenantForm.getRawValue()
    };

    this.juridiqueService
      .createAvenant(payload)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.avenantForm.reset({
            typeAvenant: 'REVISION_DUREE',
            ancienneValeur: '',
            nouvelleValeur: '',
            motif: '',
            dateEffet: ''
          });
          this.loadData();
          this.dossierUpdated.emit();
        },
        error: (err: HttpErrorResponse) =>
          alert(
            "Erreur lors de la création de l'avenant : " +
              ((err.error as { message?: string } | null)?.message || 'Erreur inconnue')
          )
      });
  }

  onSubmitContentieux(): void {
    if (this.contentieuxForm.invalid || this.submitting()) {
      this.contentieuxForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const payload = {
      dossierId: this.dossierId,
      ...this.contentieuxForm.getRawValue()
    };

    this.juridiqueService
      .createContentieux(payload)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.contentieuxForm.reset({
            typeContentieux: 'RAPPEL_RETARD',
            dateEmission: this.todayIso(),
            echeancePaiement: '',
            detailsRelance: ''
          });
          this.loadData();
          this.dossierUpdated.emit();
        },
        error: (err: HttpErrorResponse) =>
          alert(
            "Erreur lors de l'enregistrement de la mise en demeure : " +
              ((err.error as { message?: string } | null)?.message || 'Erreur inconnue')
          )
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
        console.error('Erreur génération notice', err);
        alert('Impossible de générer le document PDF de la mise en demeure.');
      }
    });
  }

  leverSuspension(nouveauStatut: string = 'EN_COURS_DE_PAIEMENT'): void {
    if (nouveauStatut === 'EN_COURS_DE_PAIEMENT') {
      this.juridiqueService.reactiverDossier(this.dossierId).subscribe({
        next: () => {
          alert('Le dossier a été réactivé (suspension levée) avec succès.');
          this.loadData();
          this.dossierUpdated.emit();
        },
        error: (err: HttpErrorResponse) => {
          alert(
            'Erreur lors de la réactivation : ' +
              ((err.error as { message?: string } | null)?.message || 'Erreur inconnue')
          );
        }
      });
    } else {
      const motif = prompt('Veuillez saisir le motif de la suspension / modification du dossier :');
      if (!motif) return;

      this.juridiqueService.suspendreDossier(this.dossierId, motif).subscribe({
        next: () => {
          alert('Le statut du dossier a été mis à jour avec succès.');
          this.loadData();
          this.dossierUpdated.emit();
        },
        error: (err: HttpErrorResponse) => {
          alert(
            'Erreur lors de la mise à jour du statut : ' +
              ((err.error as { message?: string } | null)?.message || 'Erreur inconnue')
          );
        }
      });
    }
  }

  marquerContentieuxResolu(contentieuxId: string): void {
    this.juridiqueService.resoudreContentieux(contentieuxId).subscribe({
      next: () => {
        alert('Le contentieux a été marqué comme résolu.');
        this.loadData();
        this.dossierUpdated.emit();
      },
      error: (err: HttpErrorResponse) => {
        alert(
          'Erreur lors de la résolution du contentieux : ' +
            ((err.error as { message?: string } | null)?.message || 'Erreur inconnue')
        );
      }
    });
  }
}