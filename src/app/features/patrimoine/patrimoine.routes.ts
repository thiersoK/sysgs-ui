import { Routes } from '@angular/router';

export const PATRIMOINE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./patrimoine-container/patrimoine-container.component').then(m => m.PatrimoineContainerComponent)
  },
  {
    path: 'patrimoine',
    loadComponent: () => import('./patrimoine/patrimoine.component').then(m => m.PatrimoineComponent)
  },
  {
    path: 'admin',
    loadComponent: () => import('./patrimoine-admin/patrimoine-admin.component').then(m => m.PatrimoineAdminComponent)
  }
];