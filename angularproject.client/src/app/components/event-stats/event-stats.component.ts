import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SignalrService, SeatUpdate } from '@services/signalr.service';
import { Subscription } from 'rxjs';

interface Event {
  id: number;
  name: string;
  date: string;
  description: string;
  stadiumId: number;
}

interface Seat {
  id: number;
  number: number;
  range: number;
  state: string;
  price: number;
  eventId: number;
}

interface EventStats {
  eventId: number;
  eventName: string;
  eventDate: string;
  totalSeats: number;
  reservedSeats: number;
  paidSeats: number;
  availableSeats: number;
  fillRate: number;  // Pourcentage de remplissage (reserved + paid)
  totalRevenue: number;  // Revenus des sièges payés
  potentialRevenue: number;  // Revenus potentiels max
}

@Component({
  selector: 'app-event-stats',
  templateUrl: './event-stats.component.html',
  styleUrls: ['./event-stats.component.css']
})
export class EventStatsComponent implements OnInit, OnDestroy {
  eventStats: EventStats[] = [];
  isLoading = true;
  errorMessage = '';
  private signalrSubscriptions: Subscription[] = [];

  constructor(
    private http: HttpClient,
    private signalrService: SignalrService
  ) { }

  async ngOnInit() {
    await this.loadEventStats();
    this.subscribeToSignalREvents();
  }

  ngOnDestroy(): void {
    this.signalrSubscriptions.forEach(sub => sub.unsubscribe());
  }

  async loadEventStats(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      // Charger tous les événements et tous les sièges en parallèle
      const [events, allSeats] = await Promise.all([
        this.http.get<Event[]>('/api/Event/list').toPromise(),
        this.http.get<Seat[]>('/api/Seat/list').toPromise()
      ]);

      if (!events || !allSeats) {
        this.errorMessage = 'Erreur lors du chargement des données';
        this.isLoading = false;
        return;
      }

      // Pour chaque événement, filtrer ses sièges et calculer les stats
      this.eventStats = events.map((event) => {
        const eventSeats = allSeats.filter(seat => seat.eventId === event.id);
        return this.calculateStats(event, eventSeats);
      });

      this.isLoading = false;
      console.log('✅ Statistiques chargées:', this.eventStats);
    } catch (error) {
      console.error('❌ Erreur lors du chargement des statistiques:', error);
      this.errorMessage = 'Erreur lors du chargement des statistiques';
      this.isLoading = false;
    }
  }

  private calculateStats(event: Event, seats: Seat[]): EventStats {
    const totalSeats = seats.length;
    const reservedSeats = seats.filter(s => s.state.toLowerCase() === 'reserved').length;
    const paidSeats = seats.filter(s => s.state.toLowerCase() === 'paid').length;
    const availableSeats = seats.filter(s => s.state.toLowerCase() === 'available').length;

    const occupiedSeats = reservedSeats + paidSeats;
    const fillRate = totalSeats > 0 ? (occupiedSeats / totalSeats) * 100 : 0;

    const totalRevenue = seats
      .filter(s => s.state.toLowerCase() === 'paid')
      .reduce((sum, seat) => sum + seat.price, 0);

    const potentialRevenue = seats.reduce((sum, seat) => sum + seat.price, 0);

    return {
      eventId: event.id,
      eventName: event.name,
      eventDate: event.date,
      totalSeats,
      reservedSeats,
      paidSeats,
      availableSeats,
      fillRate: Math.round(fillRate * 100) / 100, // Arrondi à 2 décimales
      totalRevenue,
      potentialRevenue
    };
  }

  private subscribeToSignalREvents(): void {
    // Écouter les réservations
    const reservedSub = this.signalrService.seatReserved$.subscribe(
      (update: SeatUpdate) => {
        console.log('🔔 [EventStats] Siège réservé:', update);
        this.updateStatsForEvent(update.eventId);
      }
    );

    // Écouter les paiements
    const paidSub = this.signalrService.seatPaid$.subscribe(
      (update: SeatUpdate) => {
        console.log('💳 [EventStats] Siège payé:', update);
        this.updateStatsForEvent(update.eventId);
      }
    );

    // Écouter les annulations
    const cancelledSub = this.signalrService.seatCancelled$.subscribe(
      (update: SeatUpdate) => {
        console.log('❌ [EventStats] Siège annulé:', update);
        this.updateStatsForEvent(update.eventId);
      }
    );

    this.signalrSubscriptions.push(reservedSub, paidSub, cancelledSub);
  }

  private async updateStatsForEvent(eventId: number): Promise<void> {
    try {
      // Trouver l'événement dans les stats
      const statsIndex = this.eventStats.findIndex(s => s.eventId === eventId);
      if (statsIndex === -1) {
        console.warn(`Événement ${eventId} non trouvé dans les statistiques`);
        return;
      }

      // Recharger les données de cet événement
      const [event, allSeats] = await Promise.all([
        this.http.get<Event>(`/api/Event/${eventId}`).toPromise(),
        this.http.get<Seat[]>('/api/Seat/list').toPromise()
      ]);

      if (event && allSeats) {
        // Filtrer les sièges de cet événement
        const eventSeats = allSeats.filter(seat => seat.eventId === eventId);
        // Recalculer les stats
        this.eventStats[statsIndex] = this.calculateStats(event, eventSeats);
        console.log(`✅ Stats mises à jour pour l'événement ${eventId}:`, this.eventStats[statsIndex]);
      }
    } catch (error) {
      console.error(`❌ Erreur lors de la mise à jour des stats pour l'événement ${eventId}:`, error);
    }
  }

  // Méthode utilitaire pour formater la date
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  // Méthode utilitaire pour obtenir la classe CSS selon le taux de remplissage
  getFillRateClass(fillRate: number): string {
    if (fillRate >= 90) return 'fill-rate-high';
    if (fillRate >= 50) return 'fill-rate-medium';
    return 'fill-rate-low';
  }
}
