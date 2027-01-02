import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { SouscripteurResponse } from '../../../api-services/models';
import { SouscripteurManagerService } from '../souscripteur-manager.service';

type FeedbackState = { type: 'success' | 'error'; text: string } | null;

@Component({
  selector: 'app-souscripteurs',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './souscripteurs.component.html',
})
export class SouscripteursComponent implements OnInit {
  private readonly souscripteurService = inject(SouscripteurManagerService);
  private readonly destroyRef = inject(DestroyRef);
  private listSub?: Subscription;

  readonly souscripteurs = signal<SouscripteurResponse[]>([]);
  readonly loading = signal<boolean>(false);
  readonly totalElements = signal<number>(0);
  readonly currentPage = signal<number>(0);
  readonly pageSize = signal<number>(20);
  readonly includeArchived = signal<boolean>(false);

  readonly totalPages = computed(() => {
    const size = this.pageSize();
    return size > 0 ? Math.ceil(this.totalElements() / size) : 0;
  });

  // Archivage / Réactivation
  readonly archiveTarget = signal<SouscripteurResponse | null>(null);
  readonly archiveMotif = signal<string>('');
  readonly archivingId = signal<string | null>(null);

  // Suppression
  readonly confirmDeleteTarget = signal<SouscripteurResponse | null>(null);
  readonly deletingId = signal<string | null>(null);

  // Retour utilisateur
  readonly feedbackMessage = signal<FeedbackState>(null);

  ngOnInit(): void {
    this.loadSouscripteurs(0);
  }

  toggleIncludeArchived(checked: boolean): void {
    this.includeArchived.set(checked);
    this.loadSouscripteurs(0);
  }

  loadSouscripteurs(page: number = 0): void {
    const safePage = Math.max(0, page);
    this.loading.set(true);
    this.listSub?.unsubscribe();

    this.listSub = this.souscripteurService
      .getAll(safePage, this.pageSize(), 'createdAt,desc', this.includeArchived())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: unknown) => {
          void this.applyPageResponse(res, safePage);
        },
        error: (err) => {
          console.error('Erreur lors du chargement des souscripteurs :', err);
          this.showFeedback('error', this.extractErrorMessage(err, 'Impossible de charger la liste des souscripteurs.'));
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
    this.souscripteurService
      .archive(target.id, this.archiveMotif())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.archivingId.set(null);
          this.cancelArchive();
          this.showFeedback('success', 'Souscripteur archivé avec succès.');
          this.loadSouscripteurs(this.currentPage());
        },
        error: (err) => {
          this.archivingId.set(null);
          this.cancelArchive();
          this.showFeedback(
            'error',
            this.extractErrorMessage(
              err,
              "Archivage impossible : vérifiez qu'aucun dossier actif n'est rattaché."
            )
          );
        },
      });
  }

  unarchive(souscripteur: SouscripteurResponse): void {
    if (!souscripteur.id) return;

    this.archivingId.set(souscripteur.id);
    this.souscripteurService
      .unarchive(souscripteur.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.archivingId.set(null);
          this.showFeedback('success', 'Souscripteur réactivé avec succès.');
          this.loadSouscripteurs(this.currentPage());
        },
        error: (err) => {
          this.archivingId.set(null);
          this.showFeedback(
            'error',
            this.extractErrorMessage(err, 'Impossible de réactiver ce souscripteur.')
          );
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
    this.souscripteurService
      .delete(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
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
          this.showFeedback(
            'error',
            this.extractErrorMessage(
              err,
              'Suppression impossible : ce souscripteur est probablement lié à un dossier ou un contrat.'
            )
          );
        },
      });
  }

  mathMin(a: number, b: number): number {
    return Math.min(a, b);
  }

  private async applyPageResponse(res: unknown, requestedPage: number): Promise<void> {
    let payload: any = res;

    if (res instanceof Blob) {
      try {
        payload = JSON.parse(await res.text());
      } catch (e) {
        console.error('Erreur lors du parsing du Blob JSON :', e);
        this.showFeedback('error', 'Réponse invalide reçue du serveur.');
        this.loading.set(false);
        return;
      }
    }

    const pageData = payload?.data ?? payload;
    const content: SouscripteurResponse[] = Array.isArray(pageData?.content) ? pageData.content : [];
    const total: number = typeof pageData?.totalElements === 'number' ? pageData.totalElements : content.length;

    this.souscripteurs.set(content);
    this.totalElements.set(total);
    this.currentPage.set(requestedPage);
    this.loading.set(false);
  }

  private extractErrorMessage(err: any, fallback: string): string {
    return (
      err?.originalError?.error?.message ||
      err?.error?.message ||
      err?.message ||
      fallback
    );
  }

  private showFeedback(type: 'success' | 'error', text: string): void {
    this.feedbackMessage.set({ type, text });
  }
}