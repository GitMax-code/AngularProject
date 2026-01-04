import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { Stadium } from '@components/stadium/stadium.component'
import { AuthService } from '@services/auth.service'

interface Event {
  id: number;
  name: string;
  date: string; // type date
  description: string;
  stadiumId: number;
  stadium?: Stadium;
}

@Component({
  selector: 'app-event',
  templateUrl: './event.component.html',
  styleUrls: ['./event.component.css']
})
export class EventComponent {
  events: Event[] = [];
  public message: string = '';
  constructor(private http: HttpClient, public authService: AuthService) { }

  ngOnInit(): void {
    this.getEvents();
  }

  getEvents() {
    this.http.get<Event[]>('/api/Event/list').subscribe({
      next: (result) => {
        //console.error('Chargement des events:', result);
        this.events = result;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des events:', error);
      }
    });
  }

  deleteEvent(eventId: number, name: string) {
    if (confirm(`Êtes-vous sûr de vouloir supprimer l'événement ${name} ?`)) {
      this.http.delete<Event>(`/api/Event/${eventId}`).subscribe({
        next: () => {
          this.message = `Événement ${name} supprimé avec succès`;
          this.getEvents(); // Recharger la liste
          setTimeout(() => this.message = '', 3000);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.message = 'Erreur lors de la suppression de l\'événement';
          setTimeout(() => this.message = '', 3000);
        }
      });
    }
  }

  
}
