import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('../layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'patrimoine',
        loadChildren: () => import('./features/patrimoine/patrimoine.routes').then(m => m.PATRIMOINE_ROUTES)
      },
      {
        path: 'souscripteurs',
        loadChildren: () => import('./features/souscripteurs/souscripteurs.routes').then(m => m.SOUSCRIPTEURS_ROUTES)
      },
      {
        path: 'souscriptions',
        // 🎯 Intégration du module Dossier de Souscription & Contrats
        loadChildren: () => import('./features/souscriptions/souscriptions.routes').then(m => m.SOUSCRIPTIONS_ROUTES)
      },
      {
        path: 'paiements',
        loadComponent: () => import('./features/paiements/paiements/paiements.component').then(m => m.PaiementsComponent)
      },
      {
        path: 'recouvrement',
        loadComponent: () => import('./features/recouvrement/recouvrement/recouvrement.component').then(m => m.RecouvrementComponent)
      },
      {
        path: 'comptes',
        loadComponent: () => import('./features/comptes-fondation/compte-fondation-list/compte-fondation-list.component').then(m => m.CompteFondationListComponent)
      },
      {
        path: 'rapports',
        loadComponent: () => import('./features/reports/reports-export/reports-export.component').then(m => m.ReportsExportComponent)
      },
      {
        path: 'utilisateurs',
        loadComponent: () => import('./features/utilisateurs/utilisateurs/utilisateurs.component').then(m => m.UtilisateursComponent)
      },
      {
        path: 'audit',
        loadComponent: () => import('./features/audit/components/audit-list/audit-list.component').then(m => m.AuditListComponent)
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  },
  // {
  //   path: 'verify-receipt/:reference',
  //   loadComponent: () => import('./features/verification-recus/verify-receipt/verify-receipt.component').then(m => m.VerifyReceiptComponent)
  // },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];