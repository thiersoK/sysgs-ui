import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../app/core/services/auth.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent {
  private authService = inject(AuthService);
  user = this.authService.currentUser;

  // Gestion du menu mobile
  isMobileMenuOpen = false;

  /**
   * Vérifie si l'utilisateur connecté possède un rôle spécifique ou le rôle suprême ADMINISTRATEUR_SYSTEME.
   */
  hasRole(roleCode: string): boolean {
    const usr = this.user();
    if (!usr || !usr.roles) return false;
    return usr.roles.some((r: any) => {
      const code = typeof r === 'string' ? r : r.code;
      return code === 'ADMINISTRATEUR_SYSTEME' || code === roleCode || code === `ROLE_${roleCode}`;
    });
  }

  /**
   * Vérifie si l'utilisateur possède au moins l'un des rôles de la liste.
   */
  hasAnyRole(roleCodes: string[]): boolean {
    const usr = this.user();
    if (this.hasRole('ADMINISTRATEUR_SYSTEME')) return true;
    return roleCodes.some(role => this.hasRole(role));
  }

  /**
   * Vérifie si l'utilisateur possède une permission spécifique (aligné avec JwtResponse.permissions).
   */
  hasPermission(permissionCode: string): boolean {
    const usr = this.user();
    if (!usr) return false;

    // Les administrateurs système et classiques ont tous les droits
    if (this.hasRole('ADMINISTRATEUR_SYSTEME') || this.hasRole('ADMINISTRATEUR')) {
      return true;
    }

    // Vérification dans les permissions directes de l'utilisateur (JwtResponse.permissions)
    if (usr.permissions && Array.isArray(usr.permissions)) {
      if (usr.permissions.includes(permissionCode)) {
        return true;
      }
    }

    // Vérification dans les permissions portées par les rôles
    if (usr.roles && Array.isArray(usr.roles)) {
      return usr.roles.some((r: any) => {
        if (r && r.permissions && Array.isArray(r.permissions)) {
          return r.permissions.includes(permissionCode);
        }
        return false;
      });
    }

    return false;
  }

  /**
   * Retourne le libellé ou le code du rôle à afficher dans l'en-tête.
   */
  getUserDisplayRole(): string {
    const usr = this.user();
    if (!usr || !usr.roles || usr.roles.length === 0) return 'Utilisateur';
    const firstRole = usr.roles[0];
    if (typeof firstRole === 'string') {
      return firstRole === 'ADMINISTRATEUR_SYSTEME' ? 'Admin Système' : firstRole;
    }
    return firstRole || 'Utilisateur';
  }

  logout() {
    this.authService.logout();
    window.location.href = '/auth/login';
  }
}