
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { VerifyReceiptService } from '../verify-receipt.service';

@Component({
  selector: 'app-verify-receipt',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './verify-receipt.component.html',
  styleUrl: './verify-receipt.component.css',
})
export class VerifyReceiptComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly verifyService = inject(VerifyReceiptService);

  loading = true;
  verifiedData: Record<string, any> | null = null;
  errorMessage = '';

  ngOnInit(): void {
    const reference = this.route.snapshot.paramMap.get('reference');

    if (!reference) {
      this.loading = false;
      this.errorMessage = 'Aucune référence fournie dans l’URL.';
      return;
    }

    this.verifyService.verifyReceipt(reference).subscribe({
      next: (res) => {
        this.verifiedData = res.data ?? null;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage =
          'Impossible de vérifier ce reçu. La référence est peut-être erronée.';
        console.error('Erreur de vérification du reçu :', err);
      },
    });
  }
}
