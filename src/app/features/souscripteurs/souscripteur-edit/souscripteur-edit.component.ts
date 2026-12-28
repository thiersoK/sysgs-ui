import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  AyantDroitDto,
  SouscripteurResponse,
  SouscripteurUpdateRequest,
} from '../../../api-services/models';
import { SouscripteurManagerService } from '../souscripteur-manager.service';

type TypeSouscripteur = NonNullable<SouscripteurUpdateRequest['typeSouscripteur']>;
type TypePieceIdentite = NonNullable<SouscripteurUpdateRequest['typePieceIdentite']>;

interface SouscripteurDetailApi extends SouscripteurResponse {
  designation?: string;
  nom?: string;
  postnom?: string;
  prenom?: string;
  dateNaissance?: string;
  lieuNaissance?: string;
  typePieceIdentite?: TypePieceIdentite;
  numeroPieceIdentite?: string;
  profession?: string;
  raisonSociale?: string;
  formeJuridique?: string;
  rccm?: string;
  numeroImpot?: string;
  representantLegal?: string;
  fonctionRepresentant?: string;
}

@Component({
  selector: 'app-souscripteur-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './souscripteur-edit.component.html',
})
export class SouscripteurEditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private souscripteurService = inject(SouscripteurManagerService);

  souscripteurId: string | null = null;
  matriculeClient = signal<string>('');
  loading = signal<boolean>(true);
  saving = signal<boolean>(false);
  errorMessage = signal<string>('');
  infoMessage = signal<string>('');

  form: FormGroup = this.fb.group({
    typeSouscripteur: ['PERSONNE_PHYSIQUE' as TypeSouscripteur, Validators.required],
    // Personne Physique (non retournés par SouscripteurResponse dans openapi_4.json)
    nom: ['', [Validators.maxLength(100)]],
    postnom: ['', [Validators.maxLength(100)]],
    prenom: ['', [Validators.maxLength(100)]],
    dateNaissance: [''],
    lieuNaissance: ['', [Validators.maxLength(120)]],
    typePieceIdentite: ['CARTE_ELECTEUR' as TypePieceIdentite],
    numeroPieceIdentite: ['', [Validators.maxLength(80)]],
    profession: ['', [Validators.maxLength(120)]],
    // Personne Morale (non retournés par SouscripteurResponse dans openapi_4.json)
    raisonSociale: ['', [Validators.maxLength(180)]],
    formeJuridique: ['', [Validators.maxLength(80)]],
    rccm: ['', [Validators.maxLength(80)]],
    numeroImpot: ['', [Validators.maxLength(80)]],
    representantLegal: ['', [Validators.maxLength(150)]],
    fonctionRepresentant: ['', [Validators.maxLength(120)]],
    // Coordonnées communes (requis par SouscripteurUpdateRequest)
    telephone: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{9,15}$/)]],
    email: ['', [Validators.email, Validators.maxLength(150)]],
    adresse: ['', [Validators.required, Validators.maxLength(255)]],
    // Ayants droit (AyantDroitDTO)
    ayantsDroit: this.fb.array([]),
  });

  get ayantsDroitArray(): FormArray {
    return this.form.get('ayantsDroit') as FormArray;
  }

  ngOnInit(): void {
    this.souscripteurId = this.route.snapshot.paramMap.get('id');
    if (!this.souscripteurId) {
      this.errorMessage.set('Identifiant de souscripteur manquant.');
      this.loading.set(false);
      return;
    }

    this.applyTypeValidators(this.form.get('typeSouscripteur')?.value as TypeSouscripteur);
    this.form.get('typeSouscripteur')?.valueChanges.subscribe((type: TypeSouscripteur) => {
      this.applyTypeValidators(type);
    });

    this.loadSouscripteur(this.souscripteurId);
  }

  private applyTypeValidators(type: TypeSouscripteur): void {
    const nomCtrl = this.form.get('nom');
    const raisonCtrl = this.form.get('raisonSociale');

    if (type === 'PERSONNE_MORALE') {
      nomCtrl?.setValidators([Validators.maxLength(100)]);
      raisonCtrl?.setValidators([Validators.required, Validators.maxLength(180)]);
    } else {
      raisonCtrl?.setValidators([Validators.maxLength(180)]);
      nomCtrl?.setValidators([Validators.required, Validators.maxLength(100)]);
    }

    nomCtrl?.updateValueAndValidity({ emitEvent: false });
    raisonCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  loadSouscripteur(id: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.infoMessage.set('');

    this.souscripteurService.getById(id).subscribe({
      next: async (res: unknown) => {
        const jsonRes = await this.parseResponse(res);
        const data: SouscripteurDetailApi | undefined =
          jsonRes?.data?.data ?? jsonRes?.data ?? jsonRes;

        if (data && (data.id || data.matriculeClient || data.designation || data.telephone)) {
          this.matriculeClient.set(data.matriculeClient ?? '');
          this.patchFormValues(data);
        } else {
          this.errorMessage.set('Souscripteur non trouvé.');
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement souscripteur :', err);
        this.errorMessage.set(
          err?.error?.message || 'Impossible de charger les données du souscripteur.'
        );
        this.loading.set(false);
      },
    });
  }

  patchFormValues(data: SouscripteurDetailApi): void {
    const type: TypeSouscripteur =
      (data.typeSouscripteur as TypeSouscripteur) || 'PERSONNE_PHYSIQUE';
    this.applyTypeValidators(type);

    const hasDetailedIdentity =
      data.nom !== undefined ||
      data.raisonSociale !== undefined ||
      data.postnom !== undefined ||
      data.rccm !== undefined;

    if (!hasDetailedIdentity && data.designation) {
      this.infoMessage.set(
        "L'API (SouscripteurResponse) ne renvoie pas les champs détaillés (nom/postnom/pièce/RCCM) ; seule la désignation est affichée en secours."
      );
    }

    const fallbackNom =
      type === 'PERSONNE_PHYSIQUE' && !data.nom && data.designation
        ? data.designation.trim()
        : '';
    const fallbackRaison =
      type === 'PERSONNE_MORALE' && !data.raisonSociale && data.designation
        ? data.designation.trim()
        : '';

    this.form.patchValue({
      typeSouscripteur: type,
      nom: data.nom ?? fallbackNom,
      postnom: data.postnom ?? '',
      prenom: data.prenom ?? '',
      dateNaissance: this.normalizeDateInput(data.dateNaissance),
      lieuNaissance: data.lieuNaissance ?? '',
      typePieceIdentite: data.typePieceIdentite ?? 'CARTE_ELECTEUR',
      numeroPieceIdentite: data.numeroPieceIdentite ?? '',
      profession: data.profession ?? '',
      raisonSociale: data.raisonSociale ?? fallbackRaison,
      formeJuridique: data.formeJuridique ?? '',
      rccm: data.rccm ?? '',
      numeroImpot: data.numeroImpot ?? '',
      representantLegal: data.representantLegal ?? '',
      fonctionRepresentant: data.fonctionRepresentant ?? '',
      telephone: data.telephone ?? '',
      email: data.email ?? '',
      adresse: data.adresse ?? '',
    });

    this.ayantsDroitArray.clear();
    if (Array.isArray(data.ayantsDroit)) {
      data.ayantsDroit.forEach((ad: AyantDroitDto) => {
        this.ayantsDroitArray.push(this.createAyantDroitGroup(ad));
      });
    }
  }

  private normalizeDateInput(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) return '';
    return value.slice(0, 10);
  }

  private createAyantDroitGroup(ad?: AyantDroitDto): FormGroup {
    return this.fb.group({
      nomComplet: [ad?.nomComplet ?? '', Validators.required],
      lienParente: [ad?.lienParente ?? '', Validators.required],
      telephone: [ad?.telephone ?? ''],
      pourcentagePart: [
        ad?.pourcentagePart ?? 100,
        [Validators.required, Validators.min(1), Validators.max(100)],
      ],
    });
  }

  addAyantDroit(): void {
    this.ayantsDroitArray.push(this.createAyantDroitGroup());
  }

  removeAyantDroit(index: number): void {
    this.ayantsDroitArray.removeAt(index);
  }

  onSubmit(): void {
    if (!this.souscripteurId) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Veuillez corriger les champs obligatoires avant d’enregistrer.');
      return;
    }

    const raw = this.form.getRawValue();
    const isMorale = raw.typeSouscripteur === 'PERSONNE_MORALE';

    const ayantsDroit: AyantDroitDto[] = (raw.ayantsDroit ?? []).map((ad: AyantDroitDto) => ({
      nomComplet: String(ad.nomComplet).trim(),
      lienParente: String(ad.lienParente).trim(),
      telephone: this.cleanOptional(ad.telephone),
      pourcentagePart: Number(ad.pourcentagePart),
    }));

    const payload: SouscripteurUpdateRequest = {
      typeSouscripteur: raw.typeSouscripteur,
      // Personne Physique
      nom: !isMorale ? this.cleanOptional(raw.nom) : undefined,
      postnom: !isMorale ? this.cleanOptional(raw.postnom) : undefined,
      prenom: !isMorale ? this.cleanOptional(raw.prenom) : undefined,
      dateNaissance: !isMorale ? this.cleanOptional(raw.dateNaissance) : undefined,
      lieuNaissance: !isMorale ? this.cleanOptional(raw.lieuNaissance) : undefined,
      typePieceIdentite: !isMorale
        ? (this.cleanOptional(raw.typePieceIdentite) as TypePieceIdentite | undefined)
        : undefined,
      numeroPieceIdentite: !isMorale ? this.cleanOptional(raw.numeroPieceIdentite) : undefined,
      profession: !isMorale ? this.cleanOptional(raw.profession) : undefined,
      // Personne Morale
      raisonSociale: isMorale ? this.cleanOptional(raw.raisonSociale) : undefined,
      formeJuridique: isMorale ? this.cleanOptional(raw.formeJuridique) : undefined,
      rccm: isMorale ? this.cleanOptional(raw.rccm) : undefined,
      numeroImpot: isMorale ? this.cleanOptional(raw.numeroImpot) : undefined,
      representantLegal: isMorale ? this.cleanOptional(raw.representantLegal) : undefined,
      fonctionRepresentant: isMorale ? this.cleanOptional(raw.fonctionRepresentant) : undefined,
      // Requis par SouscripteurUpdateRequest
      telephone: String(raw.telephone).trim(),
      email: this.cleanOptional(raw.email),
      adresse: String(raw.adresse).trim(),
      ayantsDroit,
    };

    this.saving.set(true);
    this.errorMessage.set('');

    this.souscripteurService.update(this.souscripteurId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/souscripteurs', this.souscripteurId]);
      },
      error: (err) => {
        console.error('Erreur mise à jour souscripteur :', err);
        this.errorMessage.set(
          err?.error?.message || 'Échec de la mise à jour du souscripteur.'
        );
        this.saving.set(false);
      },
    });
  }

  private cleanOptional(val: unknown): string | undefined {
    if (typeof val !== 'string') return undefined;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  private async parseResponse(res: unknown): Promise<any> {
    if (res instanceof Blob) {
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    }
    return res;
  }
}