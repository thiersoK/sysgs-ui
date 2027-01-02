// // import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
// // import { CommonModule } from '@angular/common';
// // import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
// // import {  
// //   UtilisateursService 
// // } from '../utilisateurs.service';
// // import { AdminResetPasswordRequest, RoleResponse, UserCreateRequest, UserResponse, UserUpdateRequest } from '../../../api-services/models';

// // @Component({
// //   selector: 'app-utilisateurs',
// //   standalone: true,
// //   imports: [CommonModule, ReactiveFormsModule],
// //   templateUrl: './utilisateurs.component.html',
// //   styleUrl: './utilisateurs.component.css',
// //   changeDetection: ChangeDetectionStrategy.OnPush // Optimisation majeure des performances de rendu
// // })
// // export class UtilisateursComponent implements OnInit {
// //   private userService = inject(UtilisateursService);
// //   private fb = inject(FormBuilder);

// //   // Utilisation des Signals pour une réactivité instantanée et un affichage ultra-rapide
// //   readonly users = signal<UserResponse[]>([]);
// //   readonly availableRoles = signal<RoleResponse[]>([]);
// //   readonly loading = signal<boolean>(false);

// //   selectedStatusFilter: 'ACTIF' | 'INACTIF' | 'BLOQUE' | 'SUSPENDU' | '' = '';

// //   showModal = false;
// //   showRolesModal = false;
// //   isEditMode = false;
// //   currentUserId: string | null = null;
// //   selectedRoleIds: string[] = [];

// //   userForm: FormGroup = this.fb.group({
// //     nom: ['', [Validators.required, Validators.maxLength(100)]],
// //     prenom: ['', [Validators.required, Validators.maxLength(100)]],
// //     username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
// //     password: ['', [Validators.required, Validators.minLength(8)]],
// //     email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
// //     telephone: ['', [Validators.pattern(/^\+?[0-9\s-]{8,20}$/)]]
// //   });

// //   ngOnInit() {
// //     this.loadUsers();
// //     this.loadRoles();
// //   }

// //   loadUsers() {
// //     this.loading.set(true);
// //     this.userService.getAllUsers(0, 50, 'dateCreation', 'desc', this.selectedStatusFilter || undefined).subscribe({
// //       next: (res) => {
// //         this.users.set(res.data?.content || []);
// //         this.loading.set(false);
// //       },
// //       error: () => { 
// //         this.loading.set(false); 
// //       }
// //     });
// //   }

// //   loadRoles() {
// //     this.userService.getAllRoles().subscribe({
// //       next: (res) => { 
// //         this.availableRoles.set(res.data || []); 
// //       }
// //     });
// //   }

// //   loadRolesMatrix() {
// //     this.showRolesModal = true;
// //   }

// //   onStatusFilterChange(event: Event) {
// //     const target = event.target as HTMLSelectElement;
// //     this.selectedStatusFilter = target.value as any;
// //     this.loadUsers();
// //   }

// //   openCreateModal() {
// //     this.isEditMode = false;
// //     this.currentUserId = null;
// //     this.selectedRoleIds = [];
// //     this.userForm.reset();
// //     this.userForm.get('username')?.setValidators([Validators.required, Validators.minLength(3)]);
// //     this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(8)]);
// //     this.userForm.get('username')?.updateValueAndValidity();
// //     this.userForm.get('password')?.updateValueAndValidity();
// //     this.showModal = true;
// //   }

// //   openEditModal(user: UserResponse) {
// //     this.isEditMode = true;
// //     this.currentUserId = user.id || null;
    
// //     // Correction : typage explicite de 'r' en RoleResponse (ou extraction sécurisée)
// //     this.selectedRoleIds = user.roles?.map((r: RoleResponse) => r.id!).filter(Boolean) || [];
    
// //     this.userForm.get('username')?.clearValidators();
// //     this.userForm.get('password')?.clearValidators();
// //     this.userForm.get('username')?.updateValueAndValidity();
// //     this.userForm.get('password')?.updateValueAndValidity();

// //     this.userForm.patchValue({
// //       nom: user.nom,
// //       prenom: user.prenom,
// //       email: user.email,
// //       telephone: user.telephone
// //     });
// //     this.showModal = true;
// //   }

// //   closeModal() {
// //     this.showModal = false;
// //   }

// //   isRoleSelected(roleId: string): boolean {
// //     return this.selectedRoleIds.includes(roleId);
// //   }

// //   onRoleCheckboxChange(roleId: string, event: Event) {
// //     const checkbox = event.target as HTMLInputElement;
// //     if (checkbox.checked) {
// //       if (!this.selectedRoleIds.includes(roleId)) {
// //         this.selectedRoleIds.push(roleId);
// //       }
// //     } else {
// //       this.selectedRoleIds = this.selectedRoleIds.filter(id => id !== roleId);
// //     }
// //   }

// //   saveUser() {
// //     if (this.userForm.invalid) return;

// //     if (this.isEditMode && this.currentUserId) {
// //       const updatePayload: UserUpdateRequest = {
// //         nom: this.userForm.value.nom,
// //         prenom: this.userForm.value.prenom,
// //         email: this.userForm.value.email,
// //         telephone: this.userForm.value.telephone,
// //         roleIds: this.selectedRoleIds
// //       };

// //       this.userService.updateUser(this.currentUserId, updatePayload).subscribe({
// //         next: () => {
// //           alert('Utilisateur mis à jour avec succès !');
// //           this.closeModal();
// //           this.loadUsers();
// //         },
// //         error: (err) => { 
// //           alert('Erreur : ' + (err.error?.message || 'Erreur serveur')); 
// //         }
// //       });
// //     } else {
// //       const createPayload: UserCreateRequest = {
// //         username: this.userForm.value.username,
// //         password: this.userForm.value.password,
// //         nom: this.userForm.value.nom,
// //         prenom: this.userForm.value.prenom,
// //         email: this.userForm.value.email,
// //         telephone: this.userForm.value.telephone,
// //         roleIds: this.selectedRoleIds,
// //         statut: 'ACTIF'
// //       };

// //       this.userService.createUser(createPayload).subscribe({
// //         next: () => {
// //           alert('Utilisateur créé avec succès !');
// //           this.closeModal();
// //           this.loadUsers();
// //         },
// //         error: (err) => { 
// //           alert('Erreur : ' + (err.error?.message || 'Erreur serveur')); 
// //         }
// //       });
// //     }
// //   }

// //   /**
// //    * Basculement de statut avec réactivité instantanée (Mise à jour directe du Signal sans latence de rechargement global)
// //    */
// //   toggleStatus(user: UserResponse) {
// //     if (!user.id || !user.statut) return;
// //     const nextStatus = user.statut === 'ACTIF' ? 'SUSPENDU' : 'ACTIF';
    
// //     if (confirm(`Voulez-vous vraiment basculer le statut de l'utilisateur à ${nextStatus} ?`)) {
// //       this.userService.changeStatus(user.id, nextStatus).subscribe({
// //         next: () => { 
// //           // Mise à jour instantanée du signal pour rafraîchir le tableau dynamiquement
// //           this.users.update(currentUsers => 
// //             currentUsers.map(u => u.id === user.id ? { ...u, statut: nextStatus as any } : u)
// //           );
// //         },
// //         error: () => { 
// //           alert('Impossible de modifier le statut (contrôle d’accès requis).'); 
// //         }
// //       });
// //     }
// //   }

// //   resetPassword(user: UserResponse) {
// //     if (!user.id || !user.username) return;
// //     const newPassword = prompt(`Entrez le nouveau mot de passe (min 8 caractères) pour ${user.username} :`);
    
// //     if (newPassword && newPassword.length >= 8) {
// //       const resetRequest: AdminResetPasswordRequest = { newPassword };
// //       this.userService.resetPasswordByAdmin(user.id, resetRequest).subscribe({
// //         next: () => { 
// //           alert('Mot de passe réinitialisé avec succès.'); 
// //         },
// //         error: () => { 
// //           alert('Erreur lors de la réinitialisation du mot de passe.'); 
// //         }
// //       });
// //     } else if (newPassword) {
// //       alert('Le mot de passe doit contenir au moins 8 caractères.');
// //     }
// //   }
// // }

// import {
//   ChangeDetectionStrategy,
//   Component,
//   computed,
//   DestroyRef,
//   inject,
//   OnInit,
//   signal,
// } from '@angular/core';
// import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
// import { CommonModule } from '@angular/common';
// import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
// import { finalize } from 'rxjs';
// import { UtilisateursService, UserStatusFilter } from '../utilisateurs.service';
// import {
//   AdminResetPasswordRequest,
//   RoleResponse,
//   UserCreateRequest,
//   UserResponse,
//   UserUpdateRequest,
// } from '../../../api-services/models';

// interface FeedbackMessage {
//   type: 'success' | 'error';
//   text: string;
// }

// @Component({
//   selector: 'app-utilisateurs',
//   standalone: true,
//   imports: [CommonModule, ReactiveFormsModule],
//   templateUrl: './utilisateurs.component.html',
//   styleUrl: './utilisateurs.component.css',
//   changeDetection: ChangeDetectionStrategy.OnPush,
// })
// export class UtilisateursComponent implements OnInit {
//   private readonly userService = inject(UtilisateursService);
//   private readonly fb = inject(NonNullableFormBuilder);
//   private readonly destroyRef = inject(DestroyRef);

//   // État réactif
//   readonly users = signal<UserResponse[]>([]);
//   readonly availableRoles = signal<RoleResponse[]>([]);
//   readonly loading = signal(false);
//   readonly submitting = signal(false);
//   readonly feedback = signal<FeedbackMessage | null>(null);

//   readonly selectedStatusFilter = signal<UserStatusFilter | ''>('');
//   readonly showModal = signal(false);
//   readonly showRolesModal = signal(false);
//   readonly isEditMode = signal(false);
//   readonly currentUserId = signal<string | null>(null);
//   readonly selectedRoleIds = signal<string[]>([]);

//   // Réinitialisation MDP inline (remplace prompt() bloquant)
//   readonly resetTargetUser = signal<UserResponse | null>(null);
//   readonly newPasswordInput = signal('');

//   readonly modalTitle = computed(() =>
//     this.isEditMode() ? 'Modifier l’Utilisateur' : 'Créer un Nouvel Utilisateur'
//   );

//   readonly selectedRoleSet = computed(() => new Set(this.selectedRoleIds()));

//   readonly userForm = this.fb.group({
//     nom: ['', [Validators.required, Validators.maxLength(100)]],
//     prenom: ['', [Validators.required, Validators.maxLength(100)]],
//     username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
//     password: ['', [Validators.required, Validators.minLength(8)]],
//     email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
//     telephone: ['', [Validators.pattern(/^\+?[0-9\s-]{8,20}$/)]],
//   });

//   ngOnInit(): void {
//     this.loadUsers();
//     this.loadRoles();
//   }

//   loadUsers(): void {
//     this.loading.set(true);
//     this.userService
//       .getAllUsers(0, 50, 'dateCreation', 'desc', this.selectedStatusFilter() || undefined)
//       .pipe(
//         takeUntilDestroyed(this.destroyRef),
//         finalize(() => this.loading.set(false))
//       )
//       .subscribe({
//         next: (res) => this.users.set(res.data?.content ?? []),
//         error: (err) => this.setError(err, 'Impossible de charger les utilisateurs.'),
//       });
//   }

//   loadRoles(): void {
//     this.userService
//       .getAllRoles()
//       .pipe(takeUntilDestroyed(this.destroyRef))
//       .subscribe({
//         next: (res) => this.availableRoles.set(res.data ?? []),
//         error: (err) => this.setError(err, 'Impossible de charger les rôles.'),
//       });
//   }

//   openRolesMatrix(): void {
//     this.showRolesModal.set(true);
//   }

//   closeRolesMatrix(): void {
//     this.showRolesModal.set(false);
//   }

//   onStatusFilterChange(event: Event): void {
//     const value = (event.target as HTMLSelectElement).value as UserStatusFilter | '';
//     this.selectedStatusFilter.set(value);
//     this.loadUsers();
//   }

//   openCreateModal(): void {
//     this.isEditMode.set(false);
//     this.currentUserId.set(null);
//     this.selectedRoleIds.set([]);
//     this.feedback.set(null);

//     this.userForm.reset();
//     this.userForm.controls.username.enable();
//     this.userForm.controls.password.enable();
//     this.showModal.set(true);
//   }

//   openEditModal(user: UserResponse): void {
//     this.isEditMode.set(true);
//     this.currentUserId.set(user.id ?? null);
//     this.feedback.set(null);

//     const roleIds = (user.roles ?? [])
//       .map((r) => r.id)
//       .filter((id): id is string => Boolean(id));
//     this.selectedRoleIds.set(roleIds);

//     this.userForm.patchValue({
//       nom: user.nom ?? '',
//       prenom: user.prenom ?? '',
//       email: user.email ?? '',
//       telephone: user.telephone ?? '',
//     });

//     // Désactivation plutôt que clearValidators pour éviter l'envoi accidentel en PUT
//     this.userForm.controls.username.disable();
//     this.userForm.controls.password.disable();
//     this.showModal.set(true);
//   }

//   closeModal(): void {
//     this.showModal.set(false);
//     this.submitting.set(false);
//   }

//   isRoleSelected(roleId: string | undefined): boolean {
//     return roleId ? this.selectedRoleSet().has(roleId) : false;
//   }

//   toggleRoleSelection(roleId: string | undefined, checked: boolean): void {
//     if (!roleId) return;
//     this.selectedRoleIds.update((current) => {
//       const next = new Set(current);
//       if (checked) next.add(roleId);
//       else next.delete(roleId);
//       return Array.from(next);
//     });
//   }

//   saveUser(): void {
//     if (this.userForm.invalid || this.submitting()) {
//       this.userForm.markAllAsTouched();
//       return;
//     }

//     const raw = this.userForm.getRawValue();
//     const roleIds = this.selectedRoleIds();

//     if (roleIds.length === 0) {
//       this.feedback.set({ type: 'error', text: 'Veuillez attribuer au moins un rôle.' });
//       return;
//     }

//     this.submitting.set(true);

//     if (this.isEditMode() && this.currentUserId()) {
//       const updatePayload: UserUpdateRequest = {
//         nom: raw.nom,
//         prenom: raw.prenom,
//         email: raw.email,
//         telephone: raw.telephone || undefined,
//         roleIds,
//       };

//       this.userService
//         .updateUser(this.currentUserId()!, updatePayload)
//         .pipe(
//           takeUntilDestroyed(this.destroyRef),
//           finalize(() => this.submitting.set(false))
//         )
//         .subscribe({
//           next: () => {
//             this.feedback.set({ type: 'success', text: 'Utilisateur mis à jour avec succès.' });
//             this.closeModal();
//             this.loadUsers();
//           },
//           error: (err) => this.setError(err, 'Échec de la mise à jour.'),
//         });
//       return;
//     }

//     const createPayload: UserCreateRequest = {
//       username: raw.username,
//       password: raw.password,
//       nom: raw.nom,
//       prenom: raw.prenom,
//       email: raw.email,
//       telephone: raw.telephone || undefined,
//       roleIds,
//       statut: 'ACTIF',
//     };

//     this.userService
//       .createUser(createPayload)
//       .pipe(
//         takeUntilDestroyed(this.destroyRef),
//         finalize(() => this.submitting.set(false))
//       )
//       .subscribe({
//         next: () => {
//           this.feedback.set({ type: 'success', text: 'Utilisateur créé avec succès.' });
//           this.closeModal();
//           this.loadUsers();
//         },
//         error: (err) => this.setError(err, 'Échec de la création.'),
//       });
//   }

//   toggleStatus(user: UserResponse): void {
//     if (!user.id || !user.statut || this.submitting()) return;
//     const nextStatus: UserStatusFilter = user.statut === 'ACTIF' ? 'SUSPENDU' : 'ACTIF';

//     this.submitting.set(true);
//     this.userService
//       .changeStatus(user.id, nextStatus)
//       .pipe(
//         takeUntilDestroyed(this.destroyRef),
//         finalize(() => this.submitting.set(false))
//       )
//       .subscribe({
//         next: () => {
//           this.users.update((current) =>
//             current.map((u) => (u.id === user.id ? { ...u, statut: nextStatus } : u))
//           );
//           this.feedback.set({
//             type: 'success',
//             text: `Statut de @${user.username} passé à ${nextStatus}.`,
//           });
//         },
//         error: (err) => this.setError(err, 'Impossible de modifier le statut.'),
//       });
//   }

//   openResetPasswordModal(user: UserResponse): void {
//     this.resetTargetUser.set(user);
//     this.newPasswordInput.set('');
//   }

//   closeResetPasswordModal(): void {
//     this.resetTargetUser.set(null);
//     this.newPasswordInput.set('');
//   }

//   confirmResetPassword(): void {
//     const target = this.resetTargetUser();
//     const pwd = this.newPasswordInput();
//     if (!target?.id || pwd.length < 8 || this.submitting()) return;

//     const payload: AdminResetPasswordRequest = { newPassword: pwd };
//     this.submitting.set(true);

//     this.userService
//       .resetPasswordByAdmin(target.id, payload)
//       .pipe(
//         takeUntilDestroyed(this.destroyRef),
//         finalize(() => this.submitting.set(false))
//       )
//       .subscribe({
//         next: () => {
//           this.feedback.set({
//             type: 'success',
//             text: `Mot de passe réinitialisé pour @${target.username}.`,
//           });
//           this.closeResetPasswordModal();
//         },
//         error: (err) => this.setError(err, 'Erreur lors de la réinitialisation.'),
//       });
//   }

//   private setError(err: unknown, fallback: string): void {
//     const anyErr = err as { error?: { message?: string; code?: string } };
//     const message = anyErr?.error?.message || fallback;
//     const code = anyErr?.error?.code ? ` [${anyErr.error.code}]` : '';
//     this.feedback.set({ type: 'error', text: `${message}${code}` });
//   }
// }

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { UtilisateursService, UserStatusFilter } from '../utilisateurs.service';
import {
  AdminResetPasswordRequest,
  PermissionCreateRequest,
  PermissionResponse,
  RoleCreateRequest,
  RoleResponse,
  RoleUpdateRequest,
  UserCreateRequest,
  UserResponse,
  UserUpdateRequest,
} from '../../../api-services/models';

interface FeedbackMessage {
  type: 'success' | 'error';
  text: string;
}

type ConfirmAction =
  | { kind: 'deactivate-user'; user: UserResponse }
  | { kind: 'delete-role'; role: RoleResponse }
  | { kind: 'delete-permission'; permission: PermissionResponse }
  | null;

const CREATE_PHONE_PATTERN = /^\+?[0-9\s-]{8,20}$/;
const UPDATE_PHONE_PATTERN = /^[a-zA-Z0-9._-]+$/;

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './utilisateurs.component.html',
  styleUrl: './utilisateurs.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UtilisateursComponent implements OnInit {
  private readonly userService = inject(UtilisateursService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  // État principal
  readonly users = signal<UserResponse[]>([]);
  readonly availableRoles = signal<RoleResponse[]>([]);
  readonly availablePermissions = signal<PermissionResponse[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly feedback = signal<FeedbackMessage | null>(null);

  readonly selectedStatusFilter = signal<UserStatusFilter | ''>('');
  readonly showModal = signal(false);
  readonly showRolesModal = signal(false);
  readonly isEditMode = signal(false);
  readonly currentUserId = signal<string | null>(null);
  readonly selectedRoleIds = signal<string[]>([]);

  // Confirmation déclarative (remplace window.confirm)
  readonly pendingConfirm = signal<ConfirmAction>(null);

  // Réinitialisation MDP
  readonly resetTargetUser = signal<UserResponse | null>(null);
  readonly newPasswordInput = signal('');

  // Création / édition de rôle
  readonly showRoleFormModal = signal(false);
  readonly editingRoleId = signal<string | null>(null);
  readonly selectedRolePermissionIds = signal<string[]>([]);

  // Création de permission
  readonly showPermissionFormModal = signal(false);

  readonly modalTitle = computed(() =>
    this.isEditMode() ? 'Modifier l’Utilisateur' : 'Créer un Nouvel Utilisateur'
  );
  readonly roleModalTitle = computed(() =>
    this.editingRoleId() ? 'Modifier le Rôle' : 'Créer un Rôle'
  );
  readonly selectedRoleSet = computed(() => new Set(this.selectedRoleIds()));
  readonly selectedRolePermissionSet = computed(() => new Set(this.selectedRolePermissionIds()));

  readonly confirmTitle = computed(() => {
    switch (this.pendingConfirm()?.kind) {
      case 'deactivate-user':
        return 'Désactiver le compte utilisateur';
      case 'delete-role':
        return 'Supprimer le rôle';
      case 'delete-permission':
        return 'Supprimer la permission';
      default:
        return 'Confirmation';
    }
  });

  readonly confirmMessage = computed(() => {
    const action = this.pendingConfirm();
    if (!action) return '';
    if (action.kind === 'deactivate-user') {
      return `Passer le compte de @${action.user.username} au statut INACTIF ?`;
    }
    if (action.kind === 'delete-role') {
      return `Supprimer définitivement le rôle ${action.role.code} ?`;
    }
    return `Supprimer définitivement la permission ${action.permission.code} ?`;
  });

  readonly userForm = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telephone: ['', [Validators.pattern(CREATE_PHONE_PATTERN)]],
  });

  readonly roleForm = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    libelle: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(255)]],
  });

  readonly permissionForm = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(100)]],
    module: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    this.loadUsers();
    this.loadRoles();
    this.loadPermissions();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.userService
      .getAllUsers(0, 50, 'dateCreation', 'desc', this.selectedStatusFilter() || undefined)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => this.users.set(res.data?.content ?? []),
        error: (err) => this.setError(err, 'Impossible de charger les utilisateurs.'),
      });
  }

  loadRoles(): void {
    this.userService
      .getAllRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (roles) => this.availableRoles.set(roles ?? []),
        error: (err) => this.setError(err, 'Impossible de charger les rôles.'),
      });
  }

  loadPermissions(): void {
    this.userService
      .getAllPermissions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (perms) => this.availablePermissions.set(perms ?? []),
        error: (err) => this.setError(err, 'Impossible de charger les permissions.'),
      });
  }

  openRolesMatrix(): void {
    this.loadRoles();
    this.loadPermissions();
    this.showRolesModal.set(true);
  }

  closeRolesMatrix(): void {
    this.showRolesModal.set(false);
  }

  onStatusFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as UserStatusFilter | '';
    this.selectedStatusFilter.set(value);
    this.loadUsers();
  }

  // --- CRUD Utilisateur ---
  openCreateModal(): void {
    this.isEditMode.set(false);
    this.currentUserId.set(null);
    this.selectedRoleIds.set([]);
    this.feedback.set(null);

    this.userForm.reset();
    this.userForm.controls.username.enable();
    this.userForm.controls.password.enable();
    this.userForm.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
    this.userForm.controls.telephone.setValidators([Validators.pattern(CREATE_PHONE_PATTERN)]);
    this.userForm.controls.password.updateValueAndValidity();
    this.userForm.controls.telephone.updateValueAndValidity();
    this.showModal.set(true);
  }

  openEditModal(user: UserResponse): void {
    this.isEditMode.set(true);
    this.currentUserId.set(user.id ?? null);
    this.feedback.set(null);

    const roleIds = (user.roles ?? [])
      .map((r) => r.id)
      .filter((id): id is string => Boolean(id));
    this.selectedRoleIds.set(roleIds);

    this.userForm.patchValue({
      nom: user.nom ?? '',
      prenom: user.prenom ?? '',
      email: user.email ?? '',
      telephone: user.telephone ?? '',
    });

    this.userForm.controls.username.disable();
    this.userForm.controls.password.clearValidators();
    this.userForm.controls.password.updateValueAndValidity();
    this.userForm.controls.password.disable();
    this.userForm.controls.telephone.setValidators([Validators.pattern(UPDATE_PHONE_PATTERN)]);
    this.userForm.controls.telephone.updateValueAndValidity();
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.submitting.set(false);
  }

  isRoleSelected(roleId: string | undefined): boolean {
    return roleId ? this.selectedRoleSet().has(roleId) : false;
  }

  toggleRoleSelection(roleId: string | undefined, checked: boolean): void {
    if (!roleId) return;
    this.selectedRoleIds.update((current) => {
      const next = new Set(current);
      if (checked) next.add(roleId);
      else next.delete(roleId);
      return Array.from(next);
    });
  }

  saveUser(): void {
    if (this.userForm.invalid || this.submitting()) {
      this.userForm.markAllAsTouched();
      return;
    }

    const raw = this.userForm.getRawValue();
    const roleIds = this.selectedRoleIds();
    if (roleIds.length === 0) {
      this.feedback.set({ type: 'error', text: 'Veuillez attribuer au moins un rôle.' });
      return;
    }

    this.submitting.set(true);

    if (this.isEditMode() && this.currentUserId()) {
      const updatePayload: UserUpdateRequest = {
        nom: raw.nom,
        prenom: raw.prenom,
        email: raw.email,
        telephone: raw.telephone.trim() || undefined,
        roleIds,
      };

      this.userService
        .updateUser(this.currentUserId()!, updatePayload)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.submitting.set(false))
        )
        .subscribe({
          next: () => {
            this.feedback.set({ type: 'success', text: 'Utilisateur mis à jour avec succès.' });
            this.closeModal();
            this.loadUsers();
          },
          error: (err) => this.setError(err, 'Échec de la mise à jour.'),
        });
      return;
    }

    const createPayload: UserCreateRequest = {
      username: raw.username.trim(),
      password: raw.password,
      nom: raw.nom,
      prenom: raw.prenom,
      email: raw.email,
      telephone: raw.telephone.trim() || undefined,
      roleIds,
      statut: 'ACTIF',
    };

    this.userService
      .createUser(createPayload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.feedback.set({ type: 'success', text: 'Utilisateur créé avec succès.' });
          this.closeModal();
          this.loadUsers();
        },
        error: (err) => this.setError(err, 'Échec de la création.'),
      });
  }

  toggleStatus(user: UserResponse): void {
    if (!user.id || !user.statut || this.submitting()) return;
    const nextStatus: UserStatusFilter = user.statut === 'ACTIF' ? 'SUSPENDU' : 'ACTIF';

    this.submitting.set(true);
    this.userService
      .changeStatus(user.id, nextStatus)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.users.update((current) =>
            current.map((u) => (u.id === user.id ? { ...u, statut: nextStatus } : u))
          );
          this.feedback.set({
            type: 'success',
            text: `Statut de @${user.username} passé à ${nextStatus}.`,
          });
        },
        error: (err) => this.setError(err, 'Impossible de modifier le statut.'),
      });
  }

  deleteUser(user: UserResponse): void {
    if (!user.id || this.submitting()) return;
    this.pendingConfirm.set({ kind: 'deactivate-user', user });
  }

  // --- Réinitialisation MDP ---
  openResetPasswordModal(user: UserResponse): void {
    this.resetTargetUser.set(user);
    this.newPasswordInput.set('');
  }

  closeResetPasswordModal(): void {
    this.resetTargetUser.set(null);
    this.newPasswordInput.set('');
  }

  confirmResetPassword(): void {
    const target = this.resetTargetUser();
    const pwd = this.newPasswordInput();
    if (!target?.id || pwd.length < 8 || this.submitting()) return;

    const payload: AdminResetPasswordRequest = { newPassword: pwd };
    this.submitting.set(true);

    this.userService
      .resetPasswordByAdmin(target.id, payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.feedback.set({
            type: 'success',
            text: `Mot de passe réinitialisé pour @${target.username}.`,
          });
          this.closeResetPasswordModal();
        },
        error: (err) => this.setError(err, 'Erreur lors de la réinitialisation.'),
      });
  }

  // --- CRUD Rôles ---
  openCreateRoleModal(): void {
    this.editingRoleId.set(null);
    this.selectedRolePermissionIds.set([]);
    this.roleForm.reset();
    this.roleForm.controls.code.enable();
    this.showRoleFormModal.set(true);
  }

  openEditRoleModal(role: RoleResponse): void {
    this.editingRoleId.set(role.id ?? null);
    this.roleForm.patchValue({
      code: role.code ?? '',
      libelle: role.libelle ?? '',
      description: role.description ?? '',
    });
    this.roleForm.controls.code.disable();

    const permCodes = new Set((role.permissions ?? []).map((p) => p.toUpperCase()));
    const permIds = this.availablePermissions()
      .filter((p) => p.id && p.code && permCodes.has(p.code.toUpperCase()))
      .map((p) => p.id!);
    this.selectedRolePermissionIds.set(permIds);
    this.showRoleFormModal.set(true);
  }

  closeRoleFormModal(): void {
    this.showRoleFormModal.set(false);
  }

  isRolePermissionSelected(permId: string | undefined): boolean {
    return permId ? this.selectedRolePermissionSet().has(permId) : false;
  }

  toggleRolePermission(permId: string | undefined, checked: boolean): void {
    if (!permId) return;
    this.selectedRolePermissionIds.update((current) => {
      const next = new Set(current);
      if (checked) next.add(permId);
      else next.delete(permId);
      return Array.from(next);
    });
  }

  saveRole(): void {
    if (this.roleForm.invalid || this.submitting()) {
      this.roleForm.markAllAsTouched();
      return;
    }

    const raw = this.roleForm.getRawValue();
    const permissionIds = this.selectedRolePermissionIds();
    this.submitting.set(true);

    const roleId = this.editingRoleId();
    if (roleId) {
      const payload: RoleUpdateRequest = {
        libelle: raw.libelle,
        description: raw.description.trim() || undefined,
        permissionIds,
      };
      this.userService
        .updateRole(roleId, payload)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.submitting.set(false))
        )
        .subscribe({
          next: () => {
            this.feedback.set({ type: 'success', text: 'Rôle mis à jour.' });
            this.closeRoleFormModal();
            this.loadRoles();
          },
          error: (err) => this.setError(err, 'Échec de la mise à jour du rôle.'),
        });
      return;
    }

    const payload: RoleCreateRequest = {
      code: raw.code.trim().toUpperCase(),
      libelle: raw.libelle,
      description: raw.description.trim() || undefined,
      permissionIds,
    };
    this.userService
      .createRole(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.feedback.set({ type: 'success', text: 'Rôle créé.' });
          this.closeRoleFormModal();
          this.loadRoles();
        },
        error: (err) => this.setError(err, 'Échec de la création du rôle.'),
      });
  }

  deleteRole(role: RoleResponse): void {
    if (!role.id || this.submitting()) return;
    this.pendingConfirm.set({ kind: 'delete-role', role });
  }

  // --- Création / suppression Permissions ---
  openCreatePermissionModal(): void {
    this.permissionForm.reset();
    this.showPermissionFormModal.set(true);
  }

  closePermissionFormModal(): void {
    this.showPermissionFormModal.set(false);
  }

  savePermission(): void {
    if (this.permissionForm.invalid || this.submitting()) {
      this.permissionForm.markAllAsTouched();
      return;
    }

    const raw = this.permissionForm.getRawValue();
    const payload: PermissionCreateRequest = {
      code: raw.code.trim().toUpperCase(),
      module: raw.module.trim().toUpperCase(),
      description: raw.description.trim() || undefined,
    };

    this.submitting.set(true);
    this.userService
      .createPermission(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.feedback.set({ type: 'success', text: 'Permission créée.' });
          this.closePermissionFormModal();
          this.loadPermissions();
        },
        error: (err) => this.setError(err, 'Échec de la création de la permission.'),
      });
  }

  deletePermission(perm: PermissionResponse): void {
    if (!perm.id || this.submitting()) return;
    this.pendingConfirm.set({ kind: 'delete-permission', permission: perm });
  }

  cancelConfirm(): void {
    if (this.submitting()) return;
    this.pendingConfirm.set(null);
  }

  executeConfirm(): void {
    const action = this.pendingConfirm();
    if (!action || this.submitting()) return;

    this.submitting.set(true);

    if (action.kind === 'deactivate-user') {
      const user = action.user;
      this.userService
        .deleteUser(user.id!)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.submitting.set(false))
        )
        .subscribe({
          next: () => {
            this.users.update((current) =>
              current.map((u) => (u.id === user.id ? { ...u, statut: 'INACTIF' } : u))
            );
            this.feedback.set({ type: 'success', text: `Utilisateur @${user.username} désactivé.` });
            this.pendingConfirm.set(null);
          },
          error: (err) => {
            this.pendingConfirm.set(null);
            this.setError(err, 'Impossible de désactiver cet utilisateur.');
          },
        });
      return;
    }

    if (action.kind === 'delete-role') {
      const role = action.role;
      this.userService
        .deleteRole(role.id!)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.submitting.set(false))
        )
        .subscribe({
          next: () => {
            this.feedback.set({ type: 'success', text: `Rôle ${role.code} supprimé.` });
            this.pendingConfirm.set(null);
            this.loadRoles();
          },
          error: (err) => {
            this.pendingConfirm.set(null);
            this.setError(err, 'Impossible de supprimer ce rôle.');
          },
        });
      return;
    }

    const perm = action.permission;
    this.userService
      .deletePermission(perm.id!)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.feedback.set({ type: 'success', text: `Permission ${perm.code} supprimée.` });
          this.pendingConfirm.set(null);
          this.loadPermissions();
        },
        error: (err) => {
          this.pendingConfirm.set(null);
          this.setError(err, 'Impossible de supprimer cette permission.');
        },
      });
  }

  private setError(err: unknown, fallback: string): void {
    const e = err as {
      message?: string;
      code?: string;
      error?: { message?: string; code?: string };
      originalError?: { error?: { message?: string; code?: string } };
    };

    const backendErr = e?.originalError?.error ?? e?.error;
    const message = backendErr?.message || e?.message || fallback;
    const code = backendErr?.code || e?.code;
    this.feedback.set({
      type: 'error',
      text: code ? `${message} [${code}]` : message,
    });
  }
}