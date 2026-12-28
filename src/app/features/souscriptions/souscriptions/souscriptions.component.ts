import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { DossierSouscriptionResponse, SouscriptionsService } from '../souscriptions.service';

@Component({
  selector: 'app-souscriptions',
  imports: [DecimalPipe],
  templateUrl: './souscriptions.component.html',
  styleUrl: './souscriptions.component.css',
})
export class SouscriptionsComponent implements OnInit {
  private service = inject(SouscriptionsService);
  dossiers: DossierSouscriptionResponse[] = [];
  loading = false;

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.loading = true;
    this.service.getDossiers().subscribe({
      next: (res) => {
        this.dossiers = res.data?.content || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  validate(id: string) {
    this.service.validateDossier(id).subscribe({
      next: () => this.loadData()
    });
  }
}
