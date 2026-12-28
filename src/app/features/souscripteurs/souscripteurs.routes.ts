import { Routes } from '@angular/router';

export const SOUSCRIPTEURS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./souscripteurs/souscripteurs.component').then(m => m.SouscripteursComponent)
  },
  {
    path: 'nouveau',
    loadComponent: () => import('./souscripteur-create/souscripteur-create.component').then(m => m.SouscripteurCreateComponent)
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./souscripteur-edit/souscripteur-edit.component').then(m => m.SouscripteurEditComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./souscripteur-detail/souscripteur-detail.component').then(m => m.SouscripteurDetailComponent)
  }
];