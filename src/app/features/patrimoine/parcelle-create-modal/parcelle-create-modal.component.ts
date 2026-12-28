import { Component, OnInit, EventEmitter, Output, inject, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { PatrimoineService, SiteResponse, ConcessionResponse, BlocResponse, AvenueResponse } from '../patrimoine.service';

@Component({
  selector: 'app-parcelle-create-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './parcelle-create-modal.component.html',
  styleUrl: './parcelle-create-modal.component.css',
})
export class ParcelleCreateModalComponent implements OnInit, OnDestroy {
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<void>();

  private readonly patrimoineService = inject(PatrimoineService);
  private readonly fb = inject(FormBuilder);
  private readonly destroy$ = new Subject<void>();

  sites = signal<SiteResponse[]>([]);
  concessions = signal<ConcessionResponse[]>([]);
  blocs = signal<BlocResponse[]>([]);
  avenues = signal<AvenueResponse[]>([]);

  loading = false;
  errorMessage = '';

  calculatedSuperficie = 0;
  calculatedPrixTotal = 0;

  form = this.fb.group({
    avenueId: ['', Validators.required],
    numero: ['', Validators.required],
    referenceCadastrale: ['', Validators.required],
    numeroInterne: [''],
    largeur: [0, [Validators.required, Validators.min(0.01)]],
    longueur: [0, [Validators.required, Validators.min(0.01)]],
    prixUnitaireM2: [0, [Validators.required, Validators.min(0.01)]],
    observations: ['']
  });

  ngOnInit(): void {
    this.loadSites();

    this.form.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(val => {
      const largeur = Number(val.largeur) || 0;
      const longueur = Number(val.longueur) || 0;
      const prix = Number(val.prixUnitaireM2) || 0;

      this.calculatedSuperficie = largeur * longueur;
      this.calculatedPrixTotal = this.calculatedSuperficie * prix;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadSites(): void {
    this.patrimoineService.getSites()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => this.sites.set(res.data ?? [])
      });
  }

  onSiteChange(event: Event): void {
    const siteId = (event.target as HTMLSelectElement).value;
    this.concessions.set([]);
    this.blocs.set([]);
    this.avenues.set([]);
    this.form.patchValue({ avenueId: '' });

    if (siteId) {
      this.patrimoineService.getConcessions(siteId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({ next: res => this.concessions.set(res.data ?? []) });
    }
  }

  onConcessionChange(event: Event): void {
    const concessionId = (event.target as HTMLSelectElement).value;
    this.blocs.set([]);
    this.avenues.set([]);
    this.form.patchValue({ avenueId: '' });

    if (concessionId) {
      this.patrimoineService.getBlocs(concessionId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({ next: res => this.blocs.set(res.data ?? []) });
    }
  }

  onBlocChange(event: Event): void {
    const blocId = (event.target as HTMLSelectElement).value;
    this.avenues.set([]);
    this.form.patchValue({ avenueId: '' });

    if (blocId) {
      this.patrimoineService.getAvenues(blocId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({ next: res => this.avenues.set(res.data ?? []) });
    }
  }

  closeModal(): void {
    this.close.emit();
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading = true;
    this.errorMessage = ''; 

    const rawValues = this.form.getRawValue();

    // Construction d'un payload strictement conforme au schéma OpenAPI (ParcelleCreateRequest)
    const payload = {
      avenueId: rawValues.avenueId as string,
      numero: rawValues.numero as string,
      referenceCadastrale: rawValues.referenceCadastrale as string,
      numeroInterne: rawValues.numeroInterne || undefined,
      largeur: Number(rawValues.largeur),
      longueur: Number(rawValues.longueur),
      prixUnitaireM2: Number(rawValues.prixUnitaireM2),
      observations: rawValues.observations || undefined
    };

    this.patrimoineService.createParcelle(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loading = false;
          this.success.emit();
        },
        error: err => {
          this.loading = false;
          this.errorMessage = err.error?.message ?? 'Erreur lors de la création de la parcelle.';
        }
      });
  }
}