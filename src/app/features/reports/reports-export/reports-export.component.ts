import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ReportsExportService } from '../reports-export.service';

@Component({
  selector: 'app-reports-export',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reports-export.component.html'
})
export class ReportsExportComponent implements OnInit {
  private reportsService = inject(ReportsExportService);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);

  exporting = signal<string | null>(null);

  filterForm: FormGroup = this.fb.group({
    startDate: [''],
    endDate: [''],
    siteId: ['']
  });

  sites = signal<any[]>([]);

  ngOnInit(): void {
    this.loadSitesReferentiel();
  }

  loadSitesReferentiel(): void {
    // Appel conforme à l'endpoint OpenAPI /api/v1/patrimoine/referentiels/sites[cite: 1]
    const base = environment.apiUrl.endsWith('/api/v1') ? environment.apiUrl.substring(0, environment.apiUrl.length - 7) : environment.apiUrl;
    this.http.get<any>(`${base}/api/v1/patrimoine/referentiels/sites`).subscribe({
      next: (res) => {
        const list = res?.data || res;
        if (Array.isArray(list)) this.sites.set(list);
      },
      error: (err) => console.error("Erreur chargement des sites référentiels", err)
    });
  }

  downloadPdfVentes(): void {
    this.exporting.set('ventes-pdf');
    this.reportsService.exportVentesPdf().subscribe({
      next: (blob) => this.downloadBlob(blob, 'Rapport_Synthese_Ventes.pdf'),
      error: (err) => {
        console.error(err);
        alert("Erreur lors de l'exportation du PDF des ventes.");
        this.exporting.set(null);
      },
      complete: () => this.exporting.set(null)
    });
  }

  downloadExcelVentes(): void {
    this.exporting.set('ventes-excel');
    const { startDate, endDate } = this.filterForm.value;
    
    this.reportsService.exportVentesExcel(startDate || undefined, endDate || undefined).subscribe({
      next: (blob) => this.downloadBlob(blob, 'Rapport_Ventes_Encaissements.xlsx'),
      error: (err) => {
        console.error(err);
        alert("Erreur lors de l'exportation Excel des ventes.");
        this.exporting.set(null);
      },
      complete: () => this.exporting.set(null)
    });
  }

  downloadExcelRecouvrement(): void {
    this.exporting.set('recouvrement-excel');
    const { siteId } = this.filterForm.value;

    this.reportsService.exportRecouvrementExcel(siteId || undefined).subscribe({
      next: (blob) => this.downloadBlob(blob, 'Rapport_Balance_Agee_Recouvrement.xlsx'),
      error: (err) => {
        console.error(err);
        alert("Erreur lors de l'exportation du rapport de recouvrement.");
        this.exporting.set(null);
      },
      complete: () => this.exporting.set(null)
    });
  }

  downloadExcelPatrimoine(): void {
    this.exporting.set('patrimoine-excel');
    const { siteId } = this.filterForm.value;

    this.reportsService.exportPatrimoineExcel(siteId || undefined).subscribe({
      next: (blob) => this.downloadBlob(blob, 'Inventaire_Patrimoine_Parcelles.xlsx'),
      error: (err) => {
        console.error(err);
        alert("Erreur lors de l'exportation de l'inventaire du patrimoine.");
        this.exporting.set(null);
      },
      complete: () => this.exporting.set(null)
    });
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}