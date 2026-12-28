import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { SouscripteurManagerService } from '../souscripteur-manager.service';
import { SouscripteurCreateRequest } from '../../../api-services/models';
import { FlatpickrDirective } from '../../../shared/directives/flatpickr.directive';

function ayantsDroitTotalValidator(control: AbstractControl): ValidationErrors | null {
  const arr = control as FormArray;
  if (!arr || arr.length === 0) {
    return null;
  }
  const total = arr.controls.reduce((sum, g) => {
    const val = Number(g.get('pourcentagePart')?.value ?? 0);
    return sum + (Number.isFinite(val) ? val : 0);
  }, 0);
  return total > 100 ? { totalExceeds100: { total } } : null;
}

@Component({
  selector: 'app-souscripteur-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FlatpickrDirective],
  templateUrl: './souscripteur-create.component.html',
})
export class SouscripteurCreateComponent implements OnInit {
  private fb = inject(FormBuilder);
  private souscripteurService = inject(SouscripteurManagerService);
  private router = inject(Router);

  loading = false;
  errorMessage = '';
  selectedFile: File | null = null;

  form: FormGroup = this.fb.group({
    typeSouscripteur: ['PERSONNE_PHYSIQUE', Validators.required],
    // Champs Personne Physique
    nom: [''],
    postnom: [''],
    prenom: [''],
    dateNaissance: [''],
    lieuNaissance: [''],
    typePieceIdentite: ['CARTE_ELECTEUR'],
    numeroPieceIdentite: [''],
    profession: [''],
    // Champs Personne Morale
    raisonSociale: [''],
    formeJuridique: [''],
    rccm: [''],
    numeroImpot: [''],
    representantLegal: [''],
    fonctionRepresentant: [''],
    // Coordonnées communes
    telephone: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{9,15}$/)]],
    email: ['', [Validators.email, Validators.maxLength(150)]],
    adresse: ['', [Validators.required, Validators.maxLength(255)]],
    // Ayants droit (uniquement pour personne physique)
    ayantsDroit: this.fb.array([], ayantsDroitTotalValidator),
  });

  ngOnInit(): void {
    this.applyValidatorsForType(this.form.get('typeSouscripteur')?.value);
  }

  get ayantsDroitArray(): FormArray {
    return this.form.get('ayantsDroit') as FormArray;
  }

  onTypeChange(type: 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE'): void {
    this.applyValidatorsForType(type);
    if (type === 'PERSONNE_MORALE') {
      this.ayantsDroitArray.clear();
    }
  }

  private applyValidatorsForType(type: string): void {
    const nomCtrl = this.form.get('nom');
    const prenomCtrl = this.form.get('prenom');
    const raisonSocialeCtrl = this.form.get('raisonSociale');

    if (type === 'PERSONNE_MORALE') {
      nomCtrl?.clearValidators();
      prenomCtrl?.clearValidators();
      raisonSocialeCtrl?.setValidators([Validators.required, Validators.maxLength(180)]);
    } else {
      nomCtrl?.setValidators([Validators.required, Validators.maxLength(100)]);
      prenomCtrl?.setValidators([Validators.required, Validators.maxLength(100)]);
      raisonSocialeCtrl?.clearValidators();
    }

    nomCtrl?.updateValueAndValidity();
    prenomCtrl?.updateValueAndValidity();
    raisonSocialeCtrl?.updateValueAndValidity();
  }

  addAyantDroit(): void {
    const ayantDroitGroup = this.fb.group({
      nomComplet: ['', Validators.required],
      lienParente: ['', Validators.required],
      telephone: [''],
      pourcentagePart: [100, [Validators.required, Validators.min(1), Validators.max(100)]],
    });
    this.ayantsDroitArray.push(ayantDroitGroup);
  }

  removeAyantDroit(index: number): void {
    this.ayantsDroitArray.removeAt(index);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedFile = file;
  }

  private buildPayload(): SouscripteurCreateRequest {
    const raw = this.form.getRawValue();
    const isMorale = raw.typeSouscripteur === 'PERSONNE_MORALE';

    const cleanStr = (v: unknown): string | undefined => {
      if (typeof v !== 'string') return undefined;
      const trimmed = v.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    };

    const payload: SouscripteurCreateRequest = {
      typeSouscripteur: raw.typeSouscripteur,
      telephone: raw.telephone.trim(),
      email: cleanStr(raw.email),
      adresse: raw.adresse.trim(),
    };

    if (isMorale) {
      payload.raisonSociale = cleanStr(raw.raisonSociale);
      payload.formeJuridique = cleanStr(raw.formeJuridique);
      payload.rccm = cleanStr(raw.rccm);
      payload.numeroImpot = cleanStr(raw.numeroImpot);
      payload.representantLegal = cleanStr(raw.representantLegal);
      payload.fonctionRepresentant = cleanStr(raw.fonctionRepresentant);
    } else {
      payload.nom = cleanStr(raw.nom);
      payload.postnom = cleanStr(raw.postnom);
      payload.prenom = cleanStr(raw.prenom);
      payload.dateNaissance = cleanStr(raw.dateNaissance);
      payload.lieuNaissance = cleanStr(raw.lieuNaissance);
      payload.typePieceIdentite = raw.typePieceIdentite || undefined;
      payload.numeroPieceIdentite = cleanStr(raw.numeroPieceIdentite);
      payload.profession = cleanStr(raw.profession);
      payload.ayantsDroit = this.ayantsDroitArray.controls.map((g) => ({
        nomComplet: String(g.get('nomComplet')?.value ?? '').trim(),
        lienParente: String(g.get('lienParente')?.value ?? '').trim(),
        telephone: cleanStr(g.get('telephone')?.value),
        pourcentagePart: Number(g.get('pourcentagePart')?.value),
      }));
    }

    return payload;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    const payload = this.buildPayload();

    this.souscripteurService.create(payload).subscribe({
      next: async (res: unknown) => {
        let jsonRes: any = res;
        if (res instanceof Blob) {
          const text = await res.text();
          try {
            jsonRes = JSON.parse(text);
          } catch {
            jsonRes = null;
          }
        }

        const createdId = jsonRes?.data?.id || jsonRes?.id;

        if (createdId && this.selectedFile) {
          this.souscripteurService.uploadDocument(createdId, this.selectedFile).subscribe({
            next: () => {
              this.loading = false;
              this.router.navigate(['/souscripteurs']);
            },
            error: (err) => {
              console.error('Erreur lors du téléversement du document sur Supabase S3 :', err);
              this.loading = false;
              this.errorMessage =
                'Souscripteur créé, mais échec du téléversement du document sur le stockage S3.';
            },
          });
        } else {
          this.loading = false;
          this.router.navigate(['/souscripteurs']);
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Erreur lors de la création du souscripteur :', err);
        this.errorMessage =
          err?.error?.message || 'Erreur lors de la création du souscripteur.';
      },
    });
  }
}