import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../app/core/services/auth.service';

export type RoleCode =
  | 'ADMINISTRATEUR_SYSTEME'
  | 'ADMINISTRATEUR'
  | 'AGENT_RECOUVREMENT'
  | 'RESPONSABLE_FONCIER'
  | 'AGENT_CAISSIER'
  | 'CONSULTANT';

const ROLE_LABELS: Record<string, string> = {
  ADMINISTRATEUR_SYSTEME: 'Admin Système',
  ADMINISTRATEUR: 'Administrateur',
  AGENT_RECOUVREMENT: 'Agent Recouvrement',
  RESPONSABLE_FONCIER: 'Responsable Foncier',
  AGENT_CAISSIER: 'Agent Caissier',
  CONSULTANT: 'Consultant',
};

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent {
  private readonly authService = inject(AuthService);
  readonly user = this.authService.currentUser;

  isMobileMenuOpen = false;

  private readonly normalizedRoles = computed<string[]>(() => {
    const roles = this.user()?.roles;
    if (!Array.isArray(roles)) return [];
    return roles
      .map((r: unknown) => (typeof r === 'string' ? r : (r as { code?: string })?.code ?? ''))
      .map((code) => code.replace(/^ROLE_/, ''))
      .filter(Boolean);
  });

  private readonly normalizedPermissions = computed<Set<string>>(() => {
    const usr = this.user() as { permissions?: string[]; roles?: Array<{ permissions?: string[] }> } | null;
    const set = new Set<string>();

    if (Array.isArray(usr?.permissions)) {
      usr.permissions.forEach((p) => set.add(p));
    }
    if (Array.isArray(usr?.roles)) {
      usr.roles.forEach((r) => {
        if (r && typeof r === 'object' && Array.isArray(r.permissions)) {
          r.permissions.forEach((p) => set.add(p));
        }
      });
    }
    return set;
  });

  hasRole(roleCode: RoleCode | string): boolean {
    const roles = this.normalizedRoles();
    const target = roleCode.replace(/^ROLE_/, '');
    return roles.includes('ADMINISTRATEUR_SYSTEME') || roles.includes(target);
  }

  hasAnyRole(roleCodes: Array<RoleCode | string>): boolean {
    if (this.hasRole('ADMINISTRATEUR_SYSTEME')) return true;
    return roleCodes.some((role) => this.hasRole(role));
  }

  hasPermission(permissionCode: string): boolean {
    if (!this.user()) return false;
    if (this.hasRole('ADMINISTRATEUR_SYSTEME') || this.hasRole('ADMINISTRATEUR')) {
      return true;
    }
    return this.normalizedPermissions().has(permissionCode);
  }

  hasAnyPermission(permissionCodes: string[]): boolean {
    return permissionCodes.some((code) => this.hasPermission(code));
  }

  readonly displayRole = computed<string>(() => {
    const roles = this.normalizedRoles();
    if (roles.length === 0) return 'Utilisateur';
    const primary = roles.includes('ADMINISTRATEUR_SYSTEME')
      ? 'ADMINISTRATEUR_SYSTEME'
      : roles[0];
    return ROLE_LABELS[primary] ?? primary;
  });

  logout(): void {
    this.authService.logout();
    window.location.href = '/auth/login';
  }
}