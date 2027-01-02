import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DossierSouscriptionResponse, SouscriptionsService } from '../souscriptions.service';

@Component({
  selector: 'app-souscriptions',
  imports: [DecimalPipe],
  templateUrl: './souscriptions.component.html',
  styleUrl: './souscriptions.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SouscriptionsComponent implements OnInit {
  private readonly service = inject(SouscriptionsService);

  readonly dossiers = signal<DossierSouscriptionResponse[]>([]);
  readonly loading = signal(false);
  readonly validatingId = signal<string | null>(null);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadData();
  }

  loadData(page = 0, size = 20): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.service.getDossiers(page, size).subscribe({
      next: (res) => {
        this.dossiers.set(res.data?.content ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement des dossiers :', err);
        this.dossiers.set([]);
        this.errorMessage.set(
          err?.error?.message || 'Impossible de charger les dossiers de souscription.'
        );
        this.loading.set(false);
      },
    });
  }

  validate(id: string): void {
    if (this.validatingId()) return;

    this.validatingId.set(id);
    this.errorMessage.set('');

    this.service.validateDossier(id).subscribe({
      next: () => {
        this.validatingId.set(null);
        this.loadData();
      },
      error: (err) => {
        console.error('Erreur validation dossier :', err);
        this.errorMessage.set(
          err?.error?.message || 'Impossible de valider le dossier de souscription.'
        );
        this.validatingId.set(null);
      },
    });
  }
}