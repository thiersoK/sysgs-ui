import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AvenueResponse, BlocResponse, ConcessionResponse, ParcelleResponse, ParcelleSearchFilters, ParcelleStatus, PatrimoineService, SiteResponse } from '../patrimoine.service';
import { ParcelleCreateModalComponent } from '../parcelle-create-modal/parcelle-create-modal.component';

@Component({
  selector: 'app-patrimoine',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ParcelleCreateModalComponent
  ],
  templateUrl: './patrimoine.component.html',
  styleUrl: './patrimoine.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PatrimoineComponent implements OnInit, OnDestroy {
  private readonly patrimoineService = inject(PatrimoineService);
  private readonly fb = inject(FormBuilder);
  private readonly destroy$ = new Subject<void>();

  readonly statuses: ParcelleStatus[] = [
    'DISPONIBLE',
    'RESERVEE',
    'SOUS_COMPROMIS',
    'VENDUE',
    'LITIGIEUSE',
    'INACTIF'
  ];

  readonly sites = signal<SiteResponse[]>([]);
  readonly concessions = signal<ConcessionResponse[]>([]);
  readonly blocs = signal<BlocResponse[]>([]);
  readonly avenues = signal<AvenueResponse[]>([]);

  // Conversion en Signal pour garantir l'actualisation instantanée et réactive du tableau
  readonly parcelles = signal<ParcelleResponse[]>([]);
  selectedParcelle: ParcelleResponse | null = null;

  loading = signal<boolean>(false);
  loadingReferentiels = false;
  updatingStatusId: string | null = null;

  showCreateModal = false;
  showDetailsModal = false;

  errorMessage = '';
  successMessage = '';

  page = 0;
  readonly pageSize = 20;
  totalPages = 0;
  totalElements = 0;

  readonly filtersForm = this.fb.group({
    siteId: [''],
    concessionId: [''],
    blocId: [''],
    avenueId: [''],
    status: [''],
    minPrix: [null as number | null],
    maxPrix: [null as number | null],
    minSuperficie: [null as number | null],
    maxSuperficie: [null as number | null],
    searchKeyword: ['']
  });

  ngOnInit(): void {
    this.loadSites();

    this.filtersForm.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.page = 0;
        this.loadParcelles();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadSites(): void {
    this.loadingReferentiels = true;

    this.patrimoineService.getSites()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          this.sites.set(response.data ?? []);
          this.loadingReferentiels = false;
          this.loadParcelles();
        },
        error: (error: HttpErrorResponse) => {
          this.loadingReferentiels = false;
          this.errorMessage = error.error?.message ?? 'Impossible de charger les sites.';
          this.loadParcelles();
        }
      });
  }

  onSiteChange(siteId: string): void {
    this.concessions.set([]);
    this.blocs.set([]);
    this.avenues.set([]);

    this.filtersForm.patchValue({
      concessionId: '',
      blocId: '',
      avenueId: ''
    }, { emitEvent: false });

    if (!siteId) {
      this.loadParcelles();
      return;
    }

    this.patrimoineService.getConcessions(siteId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => this.concessions.set(response.data ?? []),
        error: () => { this.errorMessage = 'Impossible de charger les concessions.'; }
      });

    this.loadParcelles();
  }

  onConcessionChange(concessionId: string): void {
    this.blocs.set([]);
    this.avenues.set([]);

    this.filtersForm.patchValue({
      blocId: '',
      avenueId: ''
    }, { emitEvent: false });

    if (!concessionId) {
      this.loadParcelles();
      return;
    }

    this.patrimoineService.getBlocs(concessionId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => this.blocs.set(response.data ?? []),
        error: () => { this.errorMessage = 'Impossible de charger les blocs.'; }
      });

    this.loadParcelles();
  }

  onBlocChange(blocId: string): void {
    this.avenues.set([]);
    this.filtersForm.patchValue({ avenueId: '' }, { emitEvent: false });

    if (!blocId) {
      this.loadParcelles();
      return;
    }

    this.patrimoineService.getAvenues(blocId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => this.avenues.set(response.data ?? []),
        error: () => { this.errorMessage = 'Impossible de charger les avenues.'; }
      });

    this.loadParcelles();
  }

  loadParcelles(): void {
    const values = this.filtersForm.getRawValue();

    const filters: ParcelleSearchFilters = {
      siteId: values.siteId || null,
      concessionId: values.concessionId || null,
      blocId: values.blocId || null,
      avenueId: values.avenueId || null,
      status: (values.status || null) as ParcelleStatus | null,
      minPrix: values.minPrix,
      maxPrix: values.maxPrix,
      minSuperficie: values.minSuperficie,
      maxSuperficie: values.maxSuperficie,
      searchKeyword: values.searchKeyword?.trim() || null,
      page: this.page,
      size: this.pageSize,
      sort: ['matricule,ASC']
    };

    this.loading.set(true);
    this.errorMessage = '';

    this.patrimoineService.searchParcelles(filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          const result = response.data;
          this.parcelles.set(result?.content ?? []);
          this.totalPages = result?.totalPages ?? 0;
          this.totalElements = result?.totalElements ?? 0;
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.parcelles.set([]);
          this.totalPages = 0;
          this.totalElements = 0;
          this.loading.set(false);
          this.errorMessage = error.error?.message ?? 'Erreur lors du chargement des parcelles.';
        }
      });
  }

  resetFilters(): void {
    this.page = 0;
    this.concessions.set([]);
    this.blocs.set([]);
    this.avenues.set([]);

    this.filtersForm.reset({
      siteId: '',
      concessionId: '',
      blocId: '',
      avenueId: '',
      status: '',
      minPrix: null,
      maxPrix: null,
      minSuperficie: null,
      maxSuperficie: null,
      searchKeyword: ''
    });
  }

  changePage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages || nextPage === this.page) {
      return;
    }
    this.page = nextPage;
    this.loadParcelles();
  }

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  onParcelleCreated(): void {
    this.showCreateModal = false;
    this.successMessage = 'Parcelle créée avec succès.';
    this.loadParcelles();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  openDetails(parcelle: ParcelleResponse): void {
    this.errorMessage = '';

    this.patrimoineService.getParcelleById(parcelle.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          this.selectedParcelle = response.data;
          this.showDetailsModal = true;
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = error.error?.message ?? 'Impossible de charger cette parcelle.';
        }
      });
  }

  closeDetails(): void {
    this.showDetailsModal = false;
    this.selectedParcelle = null;
  }

  changeStatus(parcelle: ParcelleResponse, event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const targetStatus = selectElement.value as ParcelleStatus;
    const previousStatus = parcelle.status;

    if (targetStatus === previousStatus) return;

    const confirmed = window.confirm(
      `Confirmer le changement de statut de ${parcelle.matricule} vers ${this.statusLabel(targetStatus)} ?`
    );

    if (!confirmed) {
      selectElement.value = previousStatus;
      return;
    }

    this.updatingStatusId = parcelle.id;
    this.errorMessage = '';

    this.patrimoineService.updateParcelleStatus(parcelle.id, targetStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.updatingStatusId = null;
          this.successMessage = 'Statut de la parcelle mis à jour.';
          
          // Mise à jour immédiate et réactive de la liste dans le signal pour rafraîchir la vue instantanément
          this.parcelles.update(currentList =>
            currentList.map(p => p.id === parcelle.id ? { ...p, status: targetStatus } : p)
          );
        },
        error: (error: HttpErrorResponse) => {
          this.updatingStatusId = null;
          selectElement.value = previousStatus;
          this.errorMessage = error.error?.message ?? 'Impossible de modifier le statut.';
        }
      });
  }

  statusLabel(status: ParcelleStatus): string {
    const labels: Record<ParcelleStatus, string> = {
      DISPONIBLE: 'Disponible',
      RESERVEE: 'Réservée',
      SOUS_COMPROMIS: 'Sous compromis',
      VENDUE: 'Vendue',
      LITIGIEUSE: 'Litigieuse',
      INACTIF: 'Inactif'
    };
    return labels[status] || status;
  }

  statusClass(status: ParcelleStatus): string {
    const classes: Record<ParcelleStatus, string> = {
      DISPONIBLE: 'bg-emerald-100 text-emerald-800',
      RESERVEE: 'bg-blue-100 text-blue-800',
      SOUS_COMPROMIS: 'bg-amber-100 text-amber-800',
      VENDUE: 'bg-purple-100 text-purple-800',
      LITIGIEUSE: 'bg-red-100 text-red-800',
      INACTIF: 'bg-slate-100 text-slate-700'
    };
    return classes[status] || 'bg-slate-100 text-slate-700';
  }

  trackById(_index: number, item: { id: string }): string {
    return item.id;
  }
}