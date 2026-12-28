import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SouscripteurResponse } from '../../../api-services/models';
import { SouscripteurManagerService } from '../souscripteur-manager.service';

@Component({
  selector: 'app-souscripteurs',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './souscripteurs.component.html',
})
export class SouscripteursComponent implements OnInit {
  private souscripteurService = inject(SouscripteurManagerService);

  souscripteurs = signal<SouscripteurResponse[]>([]);
  loading = signal<boolean>(false);
  totalElements = signal<number>(0);
  currentPage = signal<number>(0);
  pageSize = signal<number>(20);
  includeArchived = signal<boolean>(false);

  // Archivage / Réactivation
  archiveTarget = signal<SouscripteurResponse | null>(null);
  archiveMotif = signal<string>('');
  archivingId = signal<string | null>(null);

  // Suppression
  confirmDeleteTarget = signal<SouscripteurResponse | null>(null);
  deletingId = signal<string | null>(null);

  // Retour utilisateur
  feedbackMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  ngOnInit(): void {
    this.loadSouscripteurs();
  }

  toggleIncludeArchived(checked: boolean): void {
    this.includeArchived.set(checked);
    this.loadSouscripteurs(0);
  }

  async loadSouscripteurs(page: number = 0): Promise<void> {
    this.loading.set(true);

    this.souscripteurService
      .getAll(page, this.pageSize(), 'createdAt,desc', this.includeArchived())
      .subscribe({
        next: async (res: any) => {
          let jsonRes = res;

          if (res instanceof Blob) {
            const text = await res.text();
            try {
              jsonRes = JSON.parse(text);
            } catch (e) {
              console.error('Erreur lors du parsing du Blob JSON :', e);
            }
          }

          const pageData = jsonRes?.data || jsonRes;
          const content = pageData?.content || [];
          const total = pageData?.totalElements ?? content.length;

          this.souscripteurs.set(content);
          this.totalElements.set(total);
          this.currentPage.set(page);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Erreur lors du chargement des souscripteurs :', err);
          this.showFeedback('error', 'Impossible de charger la liste des souscripteurs.');
          this.loading.set(false);
        },
      });
  }

  askArchive(souscripteur: SouscripteurResponse): void {
    this.archiveTarget.set(souscripteur);
    this.archiveMotif.set(souscripteur.archiveMotif || '');
  }

  cancelArchive(): void {
    this.archiveTarget.set(null);
    this.archiveMotif.set('');
  }

  confirmArchive(): void {
    const target = this.archiveTarget();
    if (!target?.id) return;

    this.archivingId.set(target.id);
    this.souscripteurService.archive(target.id, this.archiveMotif()).subscribe({
      next: () => {
        this.archivingId.set(null);
        this.cancelArchive();
        this.showFeedback('success', 'Souscripteur archivé avec succès.');
        this.loadSouscripteurs(this.currentPage());
      },
      error: (err) => {
        this.archivingId.set(null);
        this.cancelArchive();
        const msg =
          err?.error?.message ||
          "Archivage impossible : vérifiez qu'aucun dossier actif n'est rattaché.";
        this.showFeedback('error', msg);
      },
    });
  }

  unarchive(souscripteur: SouscripteurResponse): void {
    if (!souscripteur.id) return;

    this.archivingId.set(souscripteur.id);
    this.souscripteurService.unarchive(souscripteur.id).subscribe({
      next: () => {
        this.archivingId.set(null);
        this.showFeedback('success', 'Souscripteur réactivé avec succès.');
        this.loadSouscripteurs(this.currentPage());
      },
      error: (err) => {
        this.archivingId.set(null);
        const msg = err?.error?.message || 'Impossible de réactiver ce souscripteur.';
        this.showFeedback('error', msg);
      },
    });
  }

  askDelete(souscripteur: SouscripteurResponse): void {
    this.confirmDeleteTarget.set(souscripteur);
  }

  cancelDelete(): void {
    this.confirmDeleteTarget.set(null);
  }

  confirmDelete(): void {
    const target = this.confirmDeleteTarget();
    if (!target?.id) return;

    this.deletingId.set(target.id);
    this.souscripteurService.delete(target.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.confirmDeleteTarget.set(null);
        this.showFeedback('success', 'Souscripteur supprimé avec succès.');

        const nextPage =
          this.souscripteurs().length === 1 && this.currentPage() > 0
            ? this.currentPage() - 1
            : this.currentPage();
        this.loadSouscripteurs(nextPage);
      },
      error: (err) => {
        this.deletingId.set(null);
        this.confirmDeleteTarget.set(null);
        const msg =
          err?.error?.message ||
          'Suppression impossible : ce souscripteur est probablement lié à un dossier ou un contrat.';
        this.showFeedback('error', msg);
      },
    });
  }

  mathMin(a: number, b: number): number {
    return Math.min(a, b);
  }

  private showFeedback(type: 'success' | 'error', text: string): void {
    this.feedbackMessage.set({ type, text });
  }
}