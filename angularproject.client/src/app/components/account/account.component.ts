import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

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
  selector: 'app-account',
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.css']
})
export class AccountComponent implements OnInit {
  user: User | null = null;
  userForm: FormGroup;
  isEditing = false;
  isLoading = false;
  message = '';

  constructor(
    private http: HttpClient,
    private fb: FormBuilder
  ) {
    this.userForm = this.createForm();
  }

  // Le reste du code reste identique...
  ngOnInit(): void {
    this.getUser();
  }

  createForm(): FormGroup {
    return this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      emailAddress: ['', [Validators.required, Validators.email]],
      password: [''],
      givenName: [''],
      surname: [''],
      role: ['']
    });
  }

  getUser() {
    this.isLoading = true;
    this.http.get<User>(`/api/User/current`).subscribe({
      next: (result) => {
        this.user = result;
        console.log('📋 Données utilisateur chargées:', result);
        this.userForm.patchValue(result);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement de l\'utilisateur:', error);
        this.message = 'Erreur lors du chargement des données';
        this.isLoading = false;
      }
    });
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (this.isEditing && this.user) {
      this.userForm.patchValue(this.user);
    }
  }

  cancelEdit() {
    this.isEditing = false;
    if (this.user) {
      this.userForm.patchValue(this.user);
    }
  }

  saveUser() {
    if (this.userForm.valid && this.user) {
      this.isLoading = true;
      const formValue = { ...this.userForm.value };

      const updatedUser = { ...this.user, ...formValue };

      // Si le password est vide, on ne l'envoie pas du tout
      // Le backend gardera l'ancien mot de passe en base de données
      if (!updatedUser.password || updatedUser.password.trim() === '') {
        delete updatedUser.password;
      }

      console.log('📤 Envoi des données:', updatedUser);

      this.http.put<User>(`/api/User/${this.user.id}`, updatedUser).subscribe({
        next: (result) => {
          this.user = result;
          this.isEditing = false;
          this.message = 'Modifications enregistrées avec succès';
          this.isLoading = false;

          setTimeout(() => this.message = '', 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          this.message = 'Erreur lors de la mise à jour';
          this.isLoading = false;
        }
      });
    }
  }
}
