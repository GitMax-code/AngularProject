import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject } from 'rxjs';

interface User {
  id?: number;
  username: string;
  emailAddress: string;
  password?: string;
  givenName?: string;
  surname?: string;
  role?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  [x: string]: any;

  private readonly tokenKey = 'auth_token';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  constructor(private http: HttpClient, private router: Router) { }

  // Calls AuthController.Login and returns the JWT string
  login(username: string, password: string): Observable<string> {
    // backend returns a raw token string -> request as text
    return this.http.post('/api/Auth/login', { username, password }, { responseType: 'text' as 'json' }) as Observable<string>;
  }

  setToken(token: string) {
    localStorage.setItem(this.tokenKey, token);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    this.router.navigate(['/login']);
  }

  // Pour récupérer l'ID
  getCurrentUserId(): number | null {
    const user = this.currentUserSubject.value;
    return user?.id || null;
  }

  getCurrentUser(): User | null {
    const user = this.currentUserSubject.value;
    return user || null;
  }

  getUserRole(): string | null {
    return this.currentUserSubject.value?.role || null;
  }



  // Fonction pour décoder base64 avec support UTF-8
  private base64UrlDecode(str: string): string {
    // Remplacer les caractères URL-safe
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    // Ajouter le padding si nécessaire
    const pad = base64.length % 4;
    if (pad) {
      if (pad === 1) {
        throw new Error('InvalidLengthError: Input base64url string is the wrong length to determine padding');
      }
      base64 += new Array(5 - pad).join('=');
    }

    // Décoder avec support UTF-8
    try {
      const text = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return text;
    } catch (err) {
      throw new Error('Failed to decode base64: ' + err);
    }
  }

  // Méthode améliorée pour vérifier si le token est expiré
  isTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) return true;

    try {
      const payload = JSON.parse(this.base64UrlDecode(token.split('.')[1]));
      return Date.now() >= payload.exp * 1000;
    } catch (error) {
      console.error('Erreur lors de la vérification du token:', error);
      return true;
    }
  }

  // MÃ©thode amÃ©liorÃ©e pour isLoggedIn
  isLoggedIn(): boolean {
    const token = this.getToken();
    return !!token && !this.isTokenExpired();
  }

  debugToken(): void {
    const token = this.getToken();
    if (!token) {
      console.log('❌ Aucun token trouvé');
      return;
    }

    try {
      const payload = JSON.parse(this.base64UrlDecode(token.split('.')[1]));
      console.log('🔍 Debug Token:');
      console.log(' - Payload complet:', payload);
      console.log(' - UserId:', this.getCurrentUserId());
      console.log(' - Role:', this.getUserRole());
      console.log(' - Est Admin?', this.isAdmin());
      console.log(' - Expiration:', new Date(payload.exp * 1000));
      console.log(' - Est expiré?', this.isTokenExpired());
    } catch (error) {
      console.error('❌ Erreur lors du décodage du token:', error);
    }
  }

  // ✨ Vérifier si Admin
  isAdmin(): boolean {
    return this.currentUserSubject.value?.role === 'Admin';
  }

  // ✨ Vérifier si Moderator
  isModerator(): boolean {
    return this.currentUserSubject.value?.role === 'Moderator';
  }

  // ✨ Vérifier si Admin OU Moderator (peut gérer le contenu)
  canManageContent(): boolean {
    const role = this.currentUserSubject.value?.role;
    return role === 'Admin' || role === 'Moderator';
  }

  async refreshUser(): Promise<void> {
    const retryDelay = 2000; // 2 secondes
    let attempt = 1;

    while (true) {
      try {
        console.log(`🔄 Tentative ${attempt} de chargement utilisateur...`);
        const user = await this.http.get<User>('/api/User/current').toPromise();
        this.currentUserSubject.next(user || null);
        console.log('✅ Utilisateur chargé:', user?.username, user?.role);
        return; // Succès, on sort de la boucle
      } catch (error) {
        console.warn(`⚠️ Tentative ${attempt} échouée, nouvelle tentative dans ${retryDelay / 1000}s...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        attempt++;
      }
    }
  }

}
