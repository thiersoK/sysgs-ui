import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditService } from '../../services/audit.service';
import { AuditTrail } from '../../models/audit.model';

export interface PropertyDiff {
  key: string;
  oldValue: any;
  newValue: any;
  isDifferent: boolean;
}

@Component({
  selector: 'app-audit-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './audit-list.component.html'
})
export class AuditListComponent implements OnInit {
  private auditService = inject(AuditService);

  // État applicatif via Signals
  logs = signal<AuditTrail[]>([]);
  loading = signal<boolean>(false);
  errorMessage = signal<string>('');

  // Filtres
  filterUsername = signal<string>('');
  filterEntite = signal<string>('');

  // Entités métiers référencées dans le SYS-GS
  availableEntites = [
    'Paiement',
    'DossierSouscription',
    'Souscripteur',
    'Parcelle',
    'CompteFondation',
    'User',
    'Avenant',
    'Contentieux'
  ];

  // Pagination
  page = signal<number>(0);
  size = signal<number>(10);
  totalPages = signal<number>(0);
  totalElements = signal<number>(0);

  // Modale d'inspection des états JSON
  selectedLog = signal<AuditTrail | null>(null);
  showDetailModal = signal<boolean>(false);
  activeTab = signal<'diff' | 'rawBefore' | 'rawAfter'>('diff');

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.auditService.getAuditLogs(
      this.filterUsername(),
      this.filterEntite(),
      this.page(),
      this.size()
    ).subscribe({
      next: (res) => {
        if (res && res.data) {
          const pageData = res.data;
          this.logs.set(pageData.content || []);
          this.totalPages.set(pageData.totalPages || 0);
          this.totalElements.set(pageData.totalElements || 0);
        } else {
          this.logs.set([]);
          this.totalPages.set(0);
          this.totalElements.set(0);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement du journal d\'audit :', err);
        this.errorMessage.set('Impossible de récupérer le journal d\'audit immuable du système.');
        this.loading.set(false);
      }
    });
  }

  onSearch(): void {
    this.page.set(0);
    this.loadLogs();
  }

  resetFilters(): void {
    this.filterUsername.set('');
    this.filterEntite.set('');
    this.page.set(0);
    this.loadLogs();
  }

  changePage(newPage: number): void {
    if (newPage >= 0 && newPage < this.totalPages()) {
      this.page.set(newPage);
      this.loadLogs();
    }
  }

  changeSize(newSize: number): void {
    this.size.set(newSize);
    this.page.set(0);
    this.loadLogs();
  }

  openDetails(log: AuditTrail): void {
    this.selectedLog.set(log);
    this.activeTab.set('diff');
    this.showDetailModal.set(true);
  }

  closeDetails(): void {
    this.showDetailModal.set(false);
    this.selectedLog.set(null);
  }

  formatJson(jsonString?: string): string {
    if (!jsonString) return 'Aucun état capturé';
    try {
      let parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
      // Gère le double encodage JSON éventuel
      if (typeof parsed === 'string') {
        parsed = JSON.parse(parsed);
      }
      return JSON.stringify(parsed, null, 2);
    } catch (e) {
      return jsonString;
    }
  }

  /**
   * Calcule le delta entre l'état AVANT et l'état APRÈS de manière robuste (gérant le parsing et le double encodage)
   */
  /**
   * Calcule le delta entre l'état AVANT et l'état APRÈS de manière robuste (gérant les objets et les textes bruts)
   */
  getDiffProperties(): PropertyDiff[] {
    const log = this.selectedLog();
    if (!log) return [];

    const parseToObj = (raw: any): Record<string, any> => {
      if (raw === null || raw === undefined) return {};
      
      // Si c'est déjà un objet JS
      if (typeof raw === 'object') {
        const copy = { ...raw };
        delete copy['toString'];
        return copy;
      }

      let parsed = raw;
      
      if (typeof raw === 'string') {
        try {
          parsed = JSON.parse(raw);
        } catch (e) {
          // Si ce n'est pas du JSON valide, on retourne la chaîne brute sous une clé textuelle
          return { valeurBrute: raw };
        }
      }

      // Gère un éventuel double encodage JSON
      if (typeof parsed === 'string') {
        try {
          parsed = JSON.parse(parsed);
        } catch (e) {
          return { valeurBrute: parsed };
        }
      }

      if (typeof parsed === 'object' && parsed !== null) {
        delete parsed['toString'];
        return parsed;
      }

      return { valeur: parsed };
    };

    const beforeObj = parseToObj(log.etatAvant);
    const afterObj = parseToObj(log.etatApres);

    const allKeys = Array.from(new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)]))
      .filter(key => key !== 'toString');
    
    return allKeys.map(key => {
      const oldValue = beforeObj[key];
      const newValue = afterObj[key];
      const isDifferent = JSON.stringify(oldValue) !== JSON.stringify(newValue);

      return { key, oldValue, newValue, isDifferent };
    });
  }

  getActionBadgeClass(action?: string): string {
    switch (action?.toUpperCase()) {
      case 'CREATE':
      case 'CREATION':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'UPDATE':
      case 'MODIFICATION':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'CANCEL':
      case 'SUSPEND':
      case 'DELETE':
      case 'SUPPRESSION':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'VALIDATE':
      case 'REACTIVATE':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'IMPORT':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  }

  getStatusBadgeClass(resultat?: string): string {
    return resultat?.toUpperCase() === 'SUCCESS'
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-rose-100 text-rose-800';
  }
}