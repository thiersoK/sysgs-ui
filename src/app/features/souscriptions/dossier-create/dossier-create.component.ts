import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  BlocResponse,
  ConcessionResponse,
  ParcelleResponse,
  SiteResponse,
  SouscripteurResponse
} from '../../../api-services/models';

@Component({
  selector: 'app-dossier-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule],
  templateUrl: './dossier-create.component.html'
})
export class DossierCreateComponent implements OnInit {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private router = inject(Router);

  dossierForm!: FormGroup;

  // Données de référence & listes
  souscripteurs = signal<SouscripteurResponse[]>([]);
  searchSouscripteur = signal<string>('');
  showSouscripteurDropdown = signal<boolean>(false);

  sites = signal<SiteResponse[]>([]);
  concessions = signal<ConcessionResponse[]>([]);
  blocs = signal<BlocResponse[]>([]);
  parcellesDisponibles = signal<ParcelleResponse[]>([]);

  // Sélections hiérarchiques
  selectedSiteId = signal<string>('');
  selectedConcessionId = signal<string>('');
  selectedBlocId = signal<string>('');

  // États UI
  loadingSites = signal<boolean>(false);
  loadingConcessions = signal<boolean>(false);
  loadingBlocs = signal<boolean>(false);
  loadingParcelles = signal<boolean>(false);
  saving = signal<boolean>(false);
  errorMessage = signal<string>('');

  selectedSouscripteur = signal<SouscripteurResponse | null>(null);
  selectedParcelle = signal<ParcelleResponse | null>(null);

  // Filtrage réactif des souscripteurs
  filteredSouscripteurs = computed(() => {
    const query = this.searchSouscripteur().trim().toLowerCase();
    const list = this.souscripteurs();
    if (!query) return list.slice(0, 20);

    return list.filter(s =>
      (s.matriculeClient || '').toLowerCase().includes(query) ||
      (s.designation || '').toLowerCase().includes(query) ||
      (s.telephone || '').toLowerCase().includes(query) ||
      (s.email || '').toLowerCase().includes(query)
    );
  });

  ngOnInit(): void {
    this.initForm();
    this.loadSouscripteurs();
    this.loadSites();
    this.loadParcellesDisponibles();
  }

  initForm(): void {
    this.dossierForm = this.fb.group({
      souscripteurId: ['', [Validators.required]],
      parcelleId: ['', [Validators.required]],
      dureePrevueMois: [12, [Validators.required, Validators.min(1), Validators.max(60)]],
      notesContractuelles: ['']
    });

    this.dossierForm.get('parcelleId')?.valueChanges.subscribe(id => {
      const p = this.parcellesDisponibles().find(x => x.id === id) || null;
      this.selectedParcelle.set(p);
    });
  }

  private async extractList<T>(res: any): Promise<T[]> {
    let jsonRes = res;
    if (res instanceof Blob) {
      const text = await res.text();
      try { jsonRes = JSON.parse(text); } catch { return []; }
    }
    const data = jsonRes?.data?.content ?? jsonRes?.data ?? jsonRes?.content ?? jsonRes;
    return Array.isArray(data) ? data : [];
  }

  loadSouscripteurs(): void {
    this.http.get<any>('/api/v1/souscripteurs?size=200').subscribe({
      next: async (res) => {
        const list = await this.extractList<SouscripteurResponse>(res);
        this.souscripteurs.set(list);
      }
    });
  }

  selectSouscripteur(s: SouscripteurResponse): void {
    this.selectedSouscripteur.set(s);
    this.dossierForm.patchValue({ souscripteurId: s.id || '' });
    this.searchSouscripteur.set(`${s.matriculeClient ?? ''} - ${s.designation ?? ''}`.trim());
    this.showSouscripteurDropdown.set(false);
  }

  clearSouscripteur(): void {
    this.selectedSouscripteur.set(null);
    this.searchSouscripteur.set('');
    this.dossierForm.patchValue({ souscripteurId: '' });
  }

  loadSites(): void {
    this.loadingSites.set(true);
    this.http.get<any>('/api/v1/patrimoine/referentiels/sites').subscribe({
      next: async (res) => {
        this.sites.set(await this.extractList<SiteResponse>(res));
        this.loadingSites.set(false);
      },
      error: () => this.loadingSites.set(false)
    });
  }

  onSiteChange(siteId: string): void {
    this.selectedSiteId.set(siteId);
    this.selectedConcessionId.set('');
    this.selectedBlocId.set('');
    this.concessions.set([]);
    this.blocs.set([]);
    this.resetParcelleSelection();

    if (siteId) {
      this.loadingConcessions.set(true);
      this.http.get<any>(`/api/v1/patrimoine/referentiels/sites/${siteId}/concessions`).subscribe({
        next: async (res) => {
          this.concessions.set(await this.extractList<ConcessionResponse>(res));
          this.loadingConcessions.set(false);
        },
        error: () => this.loadingConcessions.set(false)
      });
    }

    this.loadParcellesDisponibles();
  }

  onConcessionChange(concessionId: string): void {
    this.selectedConcessionId.set(concessionId);
    this.selectedBlocId.set('');
    this.blocs.set([]);
    this.resetParcelleSelection();

    if (concessionId) {
      this.loadingBlocs.set(true);
      this.http.get<any>(`/api/v1/patrimoine/referentiels/concessions/${concessionId}/blocs`).subscribe({
        next: async (res) => {
          this.blocs.set(await this.extractList<BlocResponse>(res));
          this.loadingBlocs.set(false);
        },
        error: () => this.loadingBlocs.set(false)
      });
    }

    this.loadParcellesDisponibles();
  }

  onBlocChange(blocId: string): void {
    this.selectedBlocId.set(blocId);
    this.resetParcelleSelection();
    this.loadParcellesDisponibles();
  }

  private resetParcelleSelection(): void {
    this.dossierForm.patchValue({ parcelleId: '' });
    this.selectedParcelle.set(null);
  }

  loadParcellesDisponibles(): void {
    this.loadingParcelles.set(true);
    let params = new HttpParams()
      .set('status', 'DISPONIBLE')
      .set('size', '200');

    if (this.selectedSiteId()) params = params.set('siteId', this.selectedSiteId());
    if (this.selectedConcessionId()) params = params.set('concessionId', this.selectedConcessionId());
    if (this.selectedBlocId()) params = params.set('blocId', this.selectedBlocId());

    this.http.get<any>('/api/v1/parcelles', { params }).subscribe({
      next: async (res) => {
        this.parcellesDisponibles.set(await this.extractList<ParcelleResponse>(res));
        this.loadingParcelles.set(false);
      },
      error: () => this.loadingParcelles.set(false)
    });
  }

  onSubmit(): void {
    if (this.dossierForm.invalid) {
      this.dossierForm.markAllAsTouched();
      this.errorMessage.set('Veuillez sélectionner un souscripteur, une parcelle disponible et renseigner la durée.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    this.http.post<any>('/api/v1/souscriptions', this.dossierForm.value).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/souscriptions']);
      },
      error: (err) => {
        console.error('Erreur création dossier :', err);
        this.errorMessage.set(err.error?.message || 'Impossible de créer le dossier de souscription.');
        this.saving.set(false);
      }
    });
  }
}