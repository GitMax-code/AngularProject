import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '@services/auth.service'
export interface Stadium {
  id?: number;
  name: string;
  capacity: number;
  tarifZone: string;
  length: number;
  width: number;
}

export interface TarifZone {
  zones: PriceOption[];
}

export interface PriceOption {
  value: number;
  label: string;
  color: string;
}

@Component({
  selector: 'app-stadium',
  templateUrl: './stadium.component.html',
  styleUrls: ['./stadium.component.css']
})
export class StadiumComponent implements OnInit {
  stadiums: Stadium[] = [];
  public message: string = '';
  public isLoading: boolean = false;
  editingStadiumId: number | null = null;
  canManageStadiums = false;
  isAdmin = false;
  constructor(private http: HttpClient,
              public authService: AuthService) { }

  ngOnInit(): void {
    this.authService.refreshUser().then(() => {
      this.checkPermissions();
      console.log("utilisateur admin ou moderator", this.canManageStadiums);
    });

    this.getStadiums();
    this.checkPermissions();
    console.log("utilisateur admin ou moderator", this.canManageStadiums)
  }

  getStadiums() {
    this.http.get<Stadium[]>('/api/Stadium/list').subscribe({
      next: (result) => {
        this.stadiums = result;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des stadiums:', error);
      }
    });
  }

  checkPermissions() {
    const currentUser = this.authService.getCurrentUser();
    console.log('👤 Utilisateur actuel:', currentUser);
    console.log('🔑 Rôle:', currentUser?.role);

    this.canManageStadiums = this.authService.canManageContent();
    this.isAdmin = this.authService.isAdmin();

    console.log('✅ canManageStadiums:', this.canManageStadiums);
    console.log('✅ isAdmin:', this.isAdmin);
  }



  deleteStadium(stadiumId: number, name: string) {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le stadium ${name} ?`)) {
      this.isLoading = true;
      this.http.delete(`/api/Stadium/${stadiumId}`).subscribe({
        next: () => {
          this.message = `Stadium ${name} supprimé avec succès`;
          this.isLoading = false;
          this.getStadiums(); // Recharger la liste
          setTimeout(() => this.message = '', 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.message = 'Erreur lors de la suppression du stadium';
          this.isLoading = false;
          setTimeout(() => this.message = '', 3000);
        }
      });
    }
  }


  /**
   * Parse le JSON tarifZone et retourne un tableau de zones
   * Gère les erreurs et retourne un tableau vide si le parsing échoue
   */
  getParsedTarifZones(tarifZoneJson: string): PriceOption[] {
    try {
      if (!tarifZoneJson || tarifZoneJson.trim() === '') {
        return [];
      }

      const tarifZone: TarifZone = JSON.parse(tarifZoneJson);

      if (tarifZone && tarifZone.zones && Array.isArray(tarifZone.zones)) {
        return tarifZone.zones;
      }

      return [];
    } catch (error) {
      console.error('Erreur lors du parsing du tarifZone:', error);
      return [];
    }
  }
}


