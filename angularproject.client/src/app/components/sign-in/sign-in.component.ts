import { Component } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

interface User {
  id?: number;
  username: string;
  emailAddress: string;
  password?: string;
  givenName?: string;
  surname?: string;
  role?: string;
}

@Component({
  selector: 'app-signin',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.css']
})
export class SignInComponent {
  public newUser: Partial<User> = {};
  public message = '';
  public error = '';
  public isLoading = false;

  constructor(
    private http: HttpClient,
    private router: Router
  ) { }

  createUser() {
    this.message = '';
    this.error = '';

    // Validation
    if (!this.newUser.username || !this.newUser.emailAddress || !this.newUser.password) {
      this.error = 'Username, Email et Password sont requis.';
      return;
    }

    // Validation email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.newUser.emailAddress)) {
      this.error = 'Format d\'email invalide.';
      return;
    }

    // Validation mot de passe (minimum 6 caractères)
    if (this.newUser.password.length < 6) {
      this.error = 'Le mot de passe doit contenir au moins 6 caractères.';
      return;
    }

    this.isLoading = true;

    // Vérifier si l'utilisateur existe déjà
    this.checkUserExists(this.newUser.username!, this.newUser.emailAddress!)
      .then(exists => {
        if (exists) {
          this.error = 'Un utilisateur avec ce nom ou cet email existe déjà.';
          this.isLoading = false;
        } else {
          // Créer l'utilisateur
          this.registerUser();
        }
      })
      .catch(err => {
        console.error('Erreur lors de la vérification:', err);
        this.error = 'Erreur lors de la vérification de l\'utilisateur.';
        this.isLoading = false;
      });
  }

  private checkUserExists(username: string, email: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // Récupérer tous les utilisateurs pour vérifier
      this.http.get<User[]>('/api/User/list').subscribe({
        next: (users) => {
          const exists = users.some(u =>
            u.username.toLowerCase() === username.toLowerCase() ||
            u.emailAddress.toLowerCase() === email.toLowerCase()
          );
          resolve(exists);
        },
        error: (err) => {
          reject(err);
        }
      });
    });
  }

  private registerUser() {
    // Build payload matching backend model
    const payload: User = {
      username: this.newUser.username!,
      emailAddress: this.newUser.emailAddress!,
      password: this.newUser.password!,
      givenName: this.newUser.givenName ?? '',
      surname: this.newUser.surname ?? '',
      role: /*this.newUser.role ??*/ 'Standard'
    };

    this.http.post<User>('/api/User', payload, { observe: 'response' }).subscribe({
      next: (resp) => {
        console.log('Utilisateur créé:', resp.body);
        this.message = `Compte créé avec succès ! Redirection vers la page de connexion...`;
        this.newUser = {};
        this.isLoading = false;

        // Redirection vers login après 2 secondes
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Erreur création utilisateur', err);
        this.isLoading = false;
        if (err.status === 409) {
          this.error = 'Un utilisateur avec ce nom ou cet email existe déjà.';
        } else if (err.status === 400) {
          this.error = 'Données invalides. Veuillez vérifier les informations saisies.';
        } else {
          this.error = `Erreur lors de la création du compte: ${err.message}`;
        }
      }
    });
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }
}
