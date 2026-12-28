import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CompteFondationResponse, CompteFondationService } from '../compte-fondation.service';

@Component({
  selector: 'app-compte-fondation-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './compte-fondation-list.component.html'
})
export class CompteFondationListComponent implements OnInit {
  private compteService = inject(CompteFondationService);
  private fb = inject(FormBuilder);

  comptes = signal<CompteFondationResponse[]>([]);
  loading = signal<boolean>(false);
  errorMessage = signal<string>('');
  
  // États pour la modale de création / modification
  showModal = signal<boolean>(false);
  isEditing = signal<boolean>(false);
  selectedCompteId = signal<string | null>(null);

  compteForm: FormGroup = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    numeroCompte: ['', [Validators.required, Validators.maxLength(50)]],
    devise: ['USD', [Validators.required, Validators.maxLength(10)]],
    soldeActuel: [0, [Validators.required]],
    isActive: [true],
    description: ['', [Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    this.loadComptes();
  }

  loadComptes(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.compteService.getAllComptes().subscribe({
      next: (data) => {
        this.comptes.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error("Erreur lors du chargement des comptes", err);
        this.errorMessage.set("Impossible de charger les comptes de trésorerie.");
        this.loading.set(false);
      }
    });
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.selectedCompteId.set(null);
    this.compteForm.reset({ devise: 'USD', soldeActuel: 0, isActive: true });
    this.showModal.set(true);
  }

  openEditModal(compte: CompteFondationResponse): void {
    this.isEditing.set(true);
    this.selectedCompteId.set(compte.id);
    this.compteForm.patchValue({
      nom: compte.nom,
      numeroCompte: compte.numeroCompte,
      devise: compte.devise,
      soldeActuel: compte.soldeActuel,
      isActive: compte.isActive,
      description: compte.description
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  saveCompte(): void {
    if (this.compteForm.invalid) return;

    const formValue = this.compteForm.value;

    if (this.isEditing() && this.selectedCompteId()) {
      this.compteService.modifierCompte(this.selectedCompteId()!, formValue).subscribe({
        next: () => {
          this.loadComptes();
          this.closeModal();
        },
        error: (err) => {
          console.error("Erreur lors de la modification", err);
          alert("Échec de la modification du compte.");
        }
      });
    } else {
      this.compteService.creerCompte(formValue).subscribe({
        next: () => {
          this.loadComptes();
          this.closeModal();
        },
        error: (err) => {
          console.error("Erreur lors de la création", err);
          alert("Échec de la création du compte de trésorerie.");
        }
      });
    }
  }

  toggleStatut(compte: CompteFondationResponse): void {
    const nouveauStatut = !compte.isActive;
    const actionText = nouveauStatut ? "activer" : "désactiver";
    
    if (confirm(`Êtes-vous sûr de vouloir ${actionText} le compte ${compte.nom} ?`)) {
      this.compteService.changerStatutCompte(compte.id, nouveauStatut).subscribe({
        next: () => this.loadComptes(),
        error: (err) => {
          console.error("Erreur lors du changement de statut", err);
          alert("Échec du changement de statut du compte.");
        }
      });
    }
  }
}