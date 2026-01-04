import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
//import { AuthService } from '../services/auth.service';
import { AuthService } from '@services/auth.service';




@Injectable({
  providedIn: 'root'
})
export class LoginGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) { }

  canActivate(): boolean {
    if (this.authService.isLoggedIn()) {
      // Si déjà connecté, redirige vers la page principale
      this.router.navigate(['/event']);
      return false;
    }
    return true;
  }
}
