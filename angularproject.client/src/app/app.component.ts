import { HttpClient } from '@angular/common/http';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '@services/auth.service';
import { NotificationService } from '@services/notification.service';
import { SignalrService, SeatUpdate } from '@services/signalr.service';
import { Subscription } from 'rxjs';

interface Event {
  id: number;
  name: string;
  date: string;
  description: string;
  stadiumId: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  isLoading = true;
  private signalrSubscriptions: Subscription[] = [];

  constructor(
    private http: HttpClient,
    public authService: AuthService,
    private notificationService: NotificationService,
    private signalrService: SignalrService
  ) { }

  async ngOnInit() {
    console.log("ngOnInit()");
    if (this.authService.isLoggedIn()) {
      await this.authService.refreshUser();
    }
    this.isLoading = false;

    // Connecter SignalR et écouter les événements
    this.setupSignalR();
  }

  ngOnDestroy(): void {
    // Nettoyer les souscriptions SignalR
    this.signalrSubscriptions.forEach(sub => sub.unsubscribe());
  }

  private async setupSignalR() {
    try {
      // S'assurer que SignalR est connecté
      await this.signalrService.startConnection();

      // Écouter les réservations de sièges
      const reservedSub = this.signalrService.onSeatReserved().subscribe(
        async (update: SeatUpdate) => {
          console.log('🔔 [App] Siège réservé:', update);

          // Charger les détails de l'événement
          const event = await this.getEventDetails(update.eventId);
          const eventName = event?.name || `Événement ${update.eventId}`;

          this.notificationService.info(
            `Un siège a été réservé pour ${eventName}`,
            5000
          );
        }
      );

      // Écouter les paiements de sièges
      const paidSub = this.signalrService.onSeatPaid().subscribe(
        async (update: SeatUpdate) => {
          console.log('🔔 [App] Siège payé:', update);

          const event = await this.getEventDetails(update.eventId);
          const eventName = event?.name || `Événement ${update.eventId}`;

          this.notificationService.success(
            `Un siège a été payé pour ${eventName}`,
            5000
          );
        }
      );

      // Écouter les annulations de sièges
      const cancelledSub = this.signalrService.onSeatCancelled().subscribe(
        async (update: SeatUpdate) => {
          console.log('🔔 [App] Siège annulé:', update);

          const event = await this.getEventDetails(update.eventId);
          const eventName = event?.name || `Événement ${update.eventId}`;

          this.notificationService.warning(
            `Un siège est à nouveau disponible pour ${eventName}`,
            5000
          );
        }
      );

      this.signalrSubscriptions.push(reservedSub, paidSub, cancelledSub);

      console.log('✅ [App] Notifications SignalR configurées');
    } catch (error) {
      console.error('❌ [App] Erreur lors de la configuration SignalR:', error);
    }
  }

  private async getEventDetails(eventId: number): Promise<Event | null> {
    try {
      return await this.http.get<Event>(`/api/Event/${eventId}`).toPromise() || null;
    } catch (error) {
      console.error('❌ Erreur lors du chargement de l\'événement:', error);
      return null;
    }
  }
  /*
  getForecasts() {
    this.http.get<WeatherForecast[]>('/weatherforecast').subscribe(
      (result) => {
        this.forecasts = result;
      },
      (error) => {
        console.error(error);
      }
    );
  }
  */
  logout(): void {
    this.authService.logout();
  }

  title = 'angularproject.client';
}
