import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css']
})

export class UserComponent implements OnInit  {

  public users: User[] = [];
  public editingUserId: number | null = null;
  public availableRoles: string[] = ['Standard', 'Admin', 'Moderator']; // Adaptez selon vos rôles
  public message: string = '';
  public isLoading: boolean = false;

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    this.getUsers();
  }
  getUsers() {
    this.http.get<User[]>('/api/User/list').subscribe(
      (result) => {
        this.users = result;
        console.log(this.users)
      },
      (error) => {
        console.error(error);
      }
    );
  }


  startEdit(userId: number) {
    this.editingUserId = userId;
    this.message = '';
  }

  cancelEdit() {
    this.editingUserId = null;
    this.getUsers();
  }

  updateUserRole(user: User) {
    if (!user.id) {
      this.message = 'Erreur: ID utilisateur manquant';
      return;
    }

    this.isLoading = true;
    this.http.put<User>(`/api/User/${user.id}`, user).subscribe(
      (result) => {
        console.log('Utilisateur mis à jour:', result);
        this.message = `Rôle de ${user.username} mis à jour avec succès`;
        this.editingUserId = null;
        this.isLoading = false;

        // Effacer le message après 3 secondes
        setTimeout(() => this.message = '', 3000);
      },
      (error) => {
        console.error('Erreur lors de la mise à jour:', error);
        this.message = 'Erreur lors de la mise à jour du rôle';
        this.isLoading = false;
      }
    );
  }


  onRoleChange(user: User, newRole: string) {
    user.role = newRole;
  }

  deleteUser(userId: number, username: string) {
    if (confirm(`Êtes-vous sûr de vouloir supprimer l'utilisateur ${username} ?`)) {
      this.isLoading = true;
      this.http.delete(`/api/User/${userId}`).subscribe(
        () => {
          this.message = `Utilisateur ${username} supprimé avec succès`;
          this.getUsers(); // Recharger la liste
          setTimeout(() => this.message = '', 3000);
        },
        (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.message = 'Erreur lors de la suppression';
          this.isLoading = false;
        }
      );
    }
  }
}
