import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PatrimoineService, SiteResponse, ConcessionResponse, BlocResponse } from '../patrimoine.service';

@Component({
  selector: 'app-patrimoine-admin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './patrimoine-admin.component.html',
  styleUrls: ['./patrimoine-admin.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})

export class PatrimoineAdminComponent implements OnInit {
  
  private readonly referentielService = inject(PatrimoineService);
  private readonly fb = inject(FormBuilder);

  feedbackMessage = '';
  isError = false;

  loadingSite = false;
  loadingConcession = false;
  loadingBloc = false;
  loadingAvenue = false;
  deletingSiteId: string | null = null; // 🎯 Suivi du site en cours de suppression
  
  // Listes de données gérées via des Signals pour une réactivité maximale
  readonly sites = signal<SiteResponse[]>([]);
  readonly blocConcessions = signal<ConcessionResponse[]>([]);
  readonly avenueConcessions = signal<ConcessionResponse[]>([]);
  readonly avenueBlocs = signal<BlocResponse[]>([]);

  // Formulaires réactifs
  readonly siteForm = this.fb.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    description: ['']
  });

  readonly concessionForm = this.fb.group({
    siteId: ['', Validators.required],
    code: ['', Validators.required],
    name: ['', Validators.required]
  });

  readonly blocForm = this.fb.group({
    selectedSiteId: [''],
    concessionId: ['', Validators.required],
    code: ['', Validators.required],
    name: ['', Validators.required]
  });

  readonly avenueForm = this.fb.group({
    selectedSiteId: [''],
    selectedConcessionId: [''],
    blocId: ['', Validators.required],
    code: ['', Validators.required],
    name: ['', Validators.required]
  });

  ngOnInit(): void {
    this.loadSites();

    // Gestion de la cascade pour le Bloc (Sélection Site -> Chargement Concessions)
    this.blocForm.get('selectedSiteId')?.valueChanges.subscribe(siteId => {
      this.blocConcessions.set([]);
      this.blocForm.patchValue({ concessionId: '' }, { emitEvent: false });
      if (siteId) {
        this.loadConcessionsForBloc(siteId);
      }
    });

    // Gestion de la cascade pour l'Avenue (Site -> Concession -> Bloc)
    this.avenueForm.get('selectedSiteId')?.valueChanges.subscribe(siteId => {
      this.avenueConcessions.set([]);
      this.avenueBlocs.set([]);
      this.avenueForm.patchValue({ selectedConcessionId: '', blocId: '' }, { emitEvent: false });
      if (siteId) {
        this.loadConcessionsForAvenue(siteId);
      }
    });

    this.avenueForm.get('selectedConcessionId')?.valueChanges.subscribe(concessionId => {
      this.avenueBlocs.set([]);
      this.avenueForm.patchValue({ blocId: '' }, { emitEvent: false });
      if (concessionId) {
        this.loadBlocsForAvenue(concessionId);
      }
    });
  }

  loadSites(): void {
    this.referentielService.getSites().subscribe({
      next: (res) => {
        this.sites.set(res.data || []);
      },
      error: () => this.showError("Erreur lors du chargement des sites depuis la base de données.")
    });
  }

  loadConcessionsForBloc(siteId: string): void {
    this.referentielService.getConcessions(siteId).subscribe({
      next: (res) => {
        this.blocConcessions.set(res.data || []);
      },
      error: () => this.showError("Erreur lors du chargement des concessions pour ce site.")
    });
  }

  loadConcessionsForAvenue(siteId: string): void {
    this.referentielService.getConcessions(siteId).subscribe({
      next: (res) => {
        this.avenueConcessions.set(res.data || []);
      },
      error: () => this.showError("Erreur lors du chargement des concessions.")
    });
  }

  loadBlocsForAvenue(concessionId: string): void {
    this.referentielService.getBlocs(concessionId).subscribe({
      next: (res) => {
        this.avenueBlocs.set(res.data || []);
      },
      error: () => this.showError("Erreur lors du chargement des blocs.")
    });
  }

  createSite(): void {
    if (this.siteForm.invalid) return;
    this.loadingSite = true;
    this.referentielService.createSite(this.siteForm.getRawValue() as any).subscribe({
      next: () => {
        this.loadingSite = false;
        this.showSuccess('Site créé avec succès.');
        this.siteForm.reset();
        this.loadSites();
      },
      error: err => {
        this.loadingSite = false;
        this.showError(err.error?.message ?? 'Erreur lors de la création du site.');
      }
    });
  }

  createConcession(): void {
    if (this.concessionForm.invalid) return;
    this.loadingConcession = true;
    this.referentielService.createConcession(this.concessionForm.getRawValue() as any).subscribe({
      next: () => {
        this.loadingConcession = false;
        this.showSuccess('Concession créée avec succès.');
        this.concessionForm.reset();
      },
      error: err => {
        this.loadingConcession = false;
        this.showError(err.error?.message ?? 'Erreur lors de la création de la concession.');
      }
    });
  }

  createBloc(): void {
    if (this.blocForm.invalid) return;
    this.loadingBloc = true;
    const { concessionId, code, name } = this.blocForm.getRawValue();
    this.referentielService.createBloc({ concessionId, code, name } as any).subscribe({
      next: () => {
        this.loadingBloc = false;
        this.showSuccess('Bloc créé avec succès.');
        this.blocForm.reset();
      },
      error: err => {
        this.loadingBloc = false;
        this.showError(err.error?.message ?? 'Erreur lors de la création du bloc.');
      }
    });
  }

  createAvenue(): void {
    if (this.avenueForm.invalid) return;
    this.loadingAvenue = true;
    const { blocId, code, name } = this.avenueForm.getRawValue();
    this.referentielService.createAvenue({ blocId, code, name } as any).subscribe({
      next: () => {
        this.loadingAvenue = false;
        this.showSuccess("Avenue créée avec succès.");
        this.avenueForm.reset();
      },
      error: err => {
        this.loadingAvenue = false;
        this.showError(err.error?.message ?? "Erreur lors de la création de l'avenue.");
      }
    });
  }

  deleteSite(siteId: string, siteName: string): void {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer le site "${siteName}" ainsi que toutes ses concessions, blocs, avenues et parcelles non attribuées ?`)) {
      return;
    }

    this.deletingSiteId = siteId;
    this.referentielService.deleteSite(siteId).subscribe({
      next: () => {
        this.deletingSiteId = null;
        this.showSuccess(`Le site "${siteName}" et toute sa hiérarchie ont été supprimés avec succès.`);
        this.loadSites(); // Recharger la liste des sites
      },
      error: err => {
        this.deletingSiteId = null;
        this.showError(err.error?.message ?? "Erreur lors de la suppression en cascade du site.");
      }
    });
  }

  downloadExcelReport(): void {
    this.referentielService.exportPatrimoineExcel().subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `inventaire_patrimoine_${new Date().toISOString().slice(0, 10)}.xlsx`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.showSuccess("Rapport Excel téléchargé avec succès.");
      },
      error: () => this.showError("Erreur lors du téléchargement de l'inventaire Excel.")
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      
      this.referentielService.importPatrimoineExcel(file).subscribe({
        next: (res) => {
          const report = res.data;
          if (report) {
            let message = `Importation réussie : ${report.parcellesCreated} parcelle(s) ajoutée(s) ` +
                          `(${report.sitesCreated} site(s), ${report.concessionsCreated} concession(s), ` +
                          `${report.blocsCreated} bloc(s), ${report.avenuesCreated} avenue(s)).`;
            
            if (report.parcellesIgnoredOrError > 0) {
              message += ` ${report.parcellesIgnoredOrError} ligne(s) ignorée(s) ou en erreur.`;
              console.warn("Détails des erreurs d'importation :", report.errors);
            }
            
            this.showSuccess(message);
          } else {
            this.showSuccess("Importation des données foncières par fichier Excel réussie.");
          }

          input.value = '';
          this.loadSites();
        },
        error: err => {
          this.showError(err.error?.message ?? "Erreur lors de l'importation du fichier Excel.");
          input.value = '';
        }
      });
    }
  }

  private showSuccess(msg: string): void {
    this.isError = false;
    this.feedbackMessage = msg;
  }

  private showError(msg: string): void {
    this.isError = true;
    this.feedbackMessage = msg;
  }

  deleteSelectedSite(siteId: string): void {
    if (!siteId) {
      this.showError("Veuillez sélectionner un site à supprimer.");
      return;
    }
    const selectedSite = this.sites().find(s => s.id === siteId);
    const siteName = selectedSite ? selectedSite.name : 'Sélectionné';
    
    this.deleteSite(siteId, siteName);
  }
}