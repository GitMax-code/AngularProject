import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '@services/auth.service';


@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  async canActivate(
    route: ActivatedRouteSnapshot): Promise<boolean> {
    // Récupère les rôles autorisés depuis les données de la route
    const allowedRoles = route.data['roles'] as string[];

    // Si aucun rôle spécifié, on autorise (ne devrait pas arriver)
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }

    //Récupérer l'utilisateur connecté
    await this.authService.refreshUser(); 
    // Récupère le rôle de l'utilisateur connecté
    const userRole = this.authService.getUserRole();

    // Vérifie si le rôle de l'utilisateur est dans la liste des rôles autorisés
    
    if (userRole && allowedRoles.includes(userRole)) {
      return true; // Autorise l'accès
    } else {
      console.warn(`Accès refusé : Rôles requis [${allowedRoles.join(', ')}], vous avez : ${userRole || 'aucun'}`);
      // Redirige vers event
      this.router.navigate(['/event']);
      return false; // Bloque l'accès
    }
    
    return false;
  }
}
