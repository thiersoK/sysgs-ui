import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService, DashboardKpiResponse } from './dashboard.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  private dashboardService = inject(DashboardService);

  kpiData = signal<DashboardKpiResponse | null>(null);
  loading = signal<boolean>(false);
  refreshing = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.dashboardService.getDashboardData().subscribe({
      next: (res: any) => {
        // Extraction robuste de la donnée enveloppée ou directe selon le format OpenAPI
        const data = res?.data || res;
        this.kpiData.set(data || null);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Erreur HTTP Dashboard :', err);
        this.errorMessage.set("Impossible de charger les indicateurs du tableau de bord décisionnel.");
        this.loading.set(false);
      }
    });
  }

  refreshView(): void {
    this.refreshing.set(true);
    this.dashboardService.refreshDashboardView().subscribe({
      next: () => {
        this.loadDashboardData();
        this.refreshing.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Erreur rafraîchissement vue matérialisée :', err);
        this.refreshing.set(false);
        alert("Erreur lors du rafraîchissement de la vue matérialisée BI.");
      }
    });
  }
}