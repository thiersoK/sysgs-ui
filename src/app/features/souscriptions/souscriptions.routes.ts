import { Routes } from '@angular/router';

export const SOUSCRIPTIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./dossier-list/dossier-list.component').then(m => m.DossierListComponent)
  },
  {
    path: 'nouveau',
    loadComponent: () => import('./dossier-create/dossier-create.component').then(m => m.DossierCreateComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./dossier-detail/dossier-detail.component').then(m => m.DossierDetailComponent)
  }
];