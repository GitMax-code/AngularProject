import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  username: string = '';
  password: string = '';
  error: string = '';

  constructor(private router: Router, private authService: AuthService) { }

  async login(): Promise<void> {
    this.error = '';
    if (!this.username || !this.password) {
      this.error = 'Username et password requis';
      return;
    }

    this.authService.login(this.username, this.password).subscribe({
      next: async (token) => {
        // store token and navigate
        this.authService.setToken(token);

        // Charger les informations complètes de l'utilisateur (incluant le rôle)
        console.log('Avant refreshUser');
        await this.authService.refreshUser();
        console.log('Après refreshUser, rôle:', this.authService.getUserRole());

        this.router.navigate(['/event']);
      },
      error: (err) => {
        console.error('Login error', err);
        // backend returns plain message or JSON - prefer err.error if present
        this.error = err?.error ?? err?.message ?? 'Impossible de se connecter';
      }
    });
  }
}
