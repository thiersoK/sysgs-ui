import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DossierSouscriptionResponse } from '../../../api-services/models';
import { environment } from '../../../../environments/environment';
import { buildApiV1Endpoint } from '../../../core/utils/api-url.util';

@Component({
  selector: 'app-dossier-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dossier-list.component.html'
})
export class DossierListComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiUrl?.trim() || 'https://sysgs.vercel.app';
  private readonly souscriptionsUrl = buildApiV1Endpoint('souscriptions', this.apiBaseUrl);

  // Stock brut de tous les dossiers chargés pour la page courante
  private readonly allDossiers = signal<DossierSouscriptionResponse[]>([]);

  loading = signal<boolean>(false);
  errorMessage = signal<string>('');

  // Signaux pour les critères de recherche multicritères
  searchNumeroDossier = signal<string>('');
  searchSouscripteur = signal<string>('');

  // Pagination
  page = signal<number>(0);
  size = signal<number>(10);
  totalPages = signal<number>(0);
  totalElements = signal<number>(0);

  // Résultat synchronisé affiché dans le tableau HTML
  dossiers = computed(() => {
    const num = this.searchNumeroDossier().toLowerCase().trim();
    const sous = this.searchSouscripteur().toLowerCase().trim();

    return this.allDossiers().filter(item => {
      const matchNumero = num ? (item.numeroDossier?.toLowerCase().includes(num) ?? false) : true;
      const matchSouscripteur = sous ? (item.souscripteurDesignation?.toLowerCase().includes(sous) ?? false) : true;
      return matchNumero && matchSouscripteur;
    });
  });

  ngOnInit(): void {
    this.loadDossiers();
  }

  private async unwrapPage(res: unknown): Promise<{
    content: DossierSouscriptionResponse[];
    totalPages: number;
    totalElements: number;
  }> {
    let jsonRes: unknown = res;
    if (res instanceof Blob) {
      const text = await res.text();
      try {
        jsonRes = JSON.parse(text);
      } catch {
        return { content: [], totalPages: 0, totalElements: 0 };
      }
    }

    const obj = jsonRes as {
      data?: {
        content?: DossierSouscriptionResponse[];
        totalPages?: number;
        totalElements?: number;
      } | DossierSouscriptionResponse[];
      content?: DossierSouscriptionResponse[];
      totalPages?: number;
      totalElements?: number;
    };

    const pageData = obj?.data ?? obj;

    if (Array.isArray(pageData)) {
      return {
        content: pageData,
        totalPages: pageData.length > 0 ? 1 : 0,
        totalElements: pageData.length
      };
    }

    if (pageData && Array.isArray(pageData.content)) {
      return {
        content: pageData.content,
        totalPages: pageData.totalPages ?? 0,
        totalElements: pageData.totalElements ?? pageData.content.length
      };
    }

    return { content: [], totalPages: 0, totalElements: 0 };
  }

  loadDossiers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    const params = new HttpParams()
      .set('page', String(this.page()))
      .set('size', String(this.size()))
      .set('sort', 'createdAt,desc');

    this.http.get<unknown>(this.souscriptionsUrl, { params }).subscribe({
      next: async (res) => {
        const parsed = await this.unwrapPage(res);
        this.allDossiers.set(parsed.content);
        this.totalPages.set(parsed.totalPages);
        this.totalElements.set(parsed.totalElements);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement des dossiers :', err);
        this.allDossiers.set([]);
        this.errorMessage.set('Impossible de charger les dossiers de souscription.');
        this.loading.set(false);
      }
    });
  }

  onSearchNumeroChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchNumeroDossier.set(val);
  }

  onSearchSouscripteurChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchSouscripteur.set(val);
  }

  resetFilters(): void {
    this.searchNumeroDossier.set('');
    this.searchSouscripteur.set('');
  }

  changePage(newPage: number): void {
    if (newPage >= 0 && newPage < this.totalPages()) {
      this.page.set(newPage);
      this.loadDossiers();
    }
  }

  getStatusBadgeClass(status?: string): string {
    switch (status) {
      case 'EN_ATTENTE_VALIDATION': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'EN_COURS_DE_PAIEMENT': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'SOLDE': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'SUSPENDU': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'ANNULE': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  }

  getStatusLabel(status?: string): string {
    switch (status) {
      case 'EN_ATTENTE_VALIDATION': return 'En Attente';
      case 'EN_COURS_DE_PAIEMENT': return 'En cours de paiement';
      case 'SOLDE': return 'Soldé';
      case 'SUSPENDU': return 'Suspendu';
      case 'ANNULE': return 'Annulé';
      default: return status || 'Inconnu';
    }
  }
}