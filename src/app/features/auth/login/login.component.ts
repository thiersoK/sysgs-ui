import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, inject } from '@angular/core'; // 🎯 Importer ChangeDetectorRef
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';
import { ErrorResponse } from '../../../shared/models/error-response';
import { ValidationError } from '../../../shared/models/validation-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef); // 🎯 Injection du détecteur de changements

  loading = false;
  errorMessage = '';
  validationErrors: Array<ValidationError> = [];

  loginForm: FormGroup = this.fb.group({
    usernameOrEmail: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.validationErrors = [];

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        this.loading = false;
        this.cdr.detectChanges(); // 🎯 Forcer la mise à jour
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false; // Désactive l'état "Connexion en cours..."
        
        console.error('Erreur de connexion capturée :', err);

        const errorResponse = err.error as ErrorResponse;

        if (errorResponse) {
          if (errorResponse.validationErrors && errorResponse.validationErrors.length > 0) {
            this.validationErrors = errorResponse.validationErrors;
            this.errorMessage = 'Veuillez corriger les champs invalides ci-dessous.';
          } else if (errorResponse.message) {
            this.errorMessage = errorResponse.message; // Récupère "Email ou mot de passe incorrect."
          }
        }

        if (!this.errorMessage) {
          if (err.status === 401 || err.status === 403) {
            this.errorMessage = 'Nom d\'utilisateur/e-mail ou mot de passe incorrect.';
          } else if (err.status === 0) {
            this.errorMessage = 'Impossible de joindre le serveur.';
          } else {
            this.errorMessage = err.message || 'Une erreur inattendue est survenue.';
          }
        }

        this.cdr.detectChanges(); // 🎯 Force Angular à rafraîchir l'écran immédiatement pour enlever le loader et afficher l'erreur
      }
    });
  }
}