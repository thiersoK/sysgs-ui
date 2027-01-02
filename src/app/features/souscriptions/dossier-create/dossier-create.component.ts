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
import { environment } from '../../../../environments/environment';
import { buildApiV1Endpoint } from '../../../core/utils/api-url.util';

@Component({
  selector: 'app-dossier-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule],
  templateUrl: './dossier-create.component.html'
})
export class DossierCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';
  private readonly souscripteursUrl = buildApiV1Endpoint('souscripteurs', this.apiBaseUrl);
  private readonly referentielsUrl = buildApiV1Endpoint('patrimoine/referentiels', this.apiBaseUrl);
  private readonly parcellesUrl = buildApiV1Endpoint('parcelles', this.apiBaseUrl);
  private readonly souscriptionsUrl = buildApiV1Endpoint('souscriptions', this.apiBaseUrl);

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

  private async extractList<T>(res: unknown): Promise<T[]> {
    let jsonRes: unknown = res;
    if (res instanceof Blob) {
      const text = await res.text();
      try {
        jsonRes = JSON.parse(text);
      } catch {
        return [];
      }
    }
    const obj = jsonRes as {
      data?: { content?: T[] } | T[];
      content?: T[];
    };
    const data =
      (obj?.data && !Array.isArray(obj.data) ? obj.data.content : undefined) ??
      obj?.data ??
      obj?.content ??
      jsonRes;
    return Array.isArray(data) ? (data as T[]) : [];
  }

  loadSouscripteurs(): void {
    const params = new HttpParams().set('size', '200');
    this.http.get<unknown>(this.souscripteursUrl, { params }).subscribe({
      next: async (res) => {
        const list = await this.extractList<SouscripteurResponse>(res);
        this.souscripteurs.set(list);
      },
      error: (err) => {
        console.error('Erreur chargement souscripteurs :', err);
        this.errorMessage.set('Impossible de charger la liste des souscripteurs.');
      }
    });
  }

  selectSouscripteur(s: SouscripteurResponse): void {
    this.selectedSouscripteur.set(s);
    this.dossierForm.patchValue({ souscripteurId: s.id || '' });
    this.searchSouscripteur.set(`${s.matriculeClient ?? ''} - ${s.designation ?? ''}`.trim());
    this.showSouscripteurDropdown.set(false);
    this.errorMessage.set('');
  }

  clearSouscripteur(): void {
    this.selectedSouscripteur.set(null);
    this.searchSouscripteur.set('');
    this.dossierForm.patchValue({ souscripteurId: '' });
  }

  loadSites(): void {
    this.loadingSites.set(true);
    this.http.get<unknown>(`${this.referentielsUrl}/sites`).subscribe({
      next: async (res) => {
        this.sites.set(await this.extractList<SiteResponse>(res));
        this.loadingSites.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement sites :', err);
        this.loadingSites.set(false);
      }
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
      this.http.get<unknown>(`${this.referentielsUrl}/sites/${siteId}/concessions`).subscribe({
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
      this.http.get<unknown>(`${this.referentielsUrl}/concessions/${concessionId}/blocs`).subscribe({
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

    this.http.get<unknown>(this.parcellesUrl, { params }).subscribe({
      next: async (res) => {
        const list = await this.extractList<ParcelleResponse>(res);
        this.parcellesDisponibles.set(list);
        const currentId = this.dossierForm.get('parcelleId')?.value;
        this.selectedParcelle.set(list.find(p => p.id === currentId) || null);
        this.loadingParcelles.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement parcelles disponibles :', err);
        this.loadingParcelles.set(false);
      }
    });
  }

  onSubmit(): void {
    const parcelle = this.selectedParcelle();
    const parcelleValide = parcelle ? parcelle.status === 'DISPONIBLE' : true;

    if (this.dossierForm.invalid || !parcelleValide) {
      this.dossierForm.markAllAsTouched();
      this.errorMessage.set('Veuillez sélectionner un souscripteur, une parcelle disponible et renseigner la durée.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    this.http.post<unknown>(this.souscriptionsUrl, this.dossierForm.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/souscriptions']);
      },
      error: (err) => {
        console.error('Erreur création dossier :', err);
        this.errorMessage.set(err?.error?.message || 'Impossible de créer le dossier de souscription.');
        this.saving.set(false);
      }
    });
  }
}