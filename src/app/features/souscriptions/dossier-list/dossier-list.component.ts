import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DossierSouscriptionResponse } from '../../../api-services/models';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-dossier-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dossier-list.component.html'
})
export class DossierListComponent implements OnInit {
  private http = inject(HttpClient);

  // Stock brut de tous les dossiers chargés pour la page courante
  private allDossiers = signal<DossierSouscriptionResponse[]>([]);
  
  loading = signal<boolean>(false);
  errorMessage = signal<string>('');

  // 🎯 Signaux pour les critères de recherche multicritères
  searchNumeroDossier = signal<string>('');
  searchSouscripteur = signal<string>('');

  // Pagination
  page = signal<number>(0);
  size = signal<number>(10);
  totalPages = signal<number>(0);
  totalElements = signal<number>(0);

  // 🎯 Résultat synchronisé affiché dans le tableau HTML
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

  loadDossiers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    const base = environment.apiUrl.endsWith('/api/v1') ? environment.apiUrl.substring(0, environment.apiUrl.length - 7) : environment.apiUrl;
    const url = `${base}/api/v1/souscriptions?page=${this.page()}&size=${this.size()}&sort=createdAt,desc`;

    this.http.get<any>(url).subscribe({
      next: async (res: any) => {
        let jsonRes = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try { jsonRes = JSON.parse(text); } catch (e) {}
        }
        const pageData = jsonRes?.data || jsonRes;
        
        if (pageData && pageData.content) {
          this.allDossiers.set(pageData.content);
          this.totalPages.set(pageData.totalPages || 0);
          this.totalElements.set(pageData.totalElements || 0);
        } else if (Array.isArray(pageData)) {
          this.allDossiers.set(pageData);
          this.totalElements.set(pageData.length);
          this.totalPages.set(1);
        } else {
          this.allDossiers.set([]);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement des dossiers :', err);
        this.errorMessage.set("Impossible de charger les dossiers de souscription.");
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