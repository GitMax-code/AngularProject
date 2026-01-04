import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';

export interface SeatUpdate {
  eventId: number;
  seatId: number;
  newState: string;
}

@Injectable({
  providedIn: 'root'
})
export class SignalrService {
  private hubConnection: signalR.HubConnection | null = null;
  private readonly hubUrl = 'http://localhost:5026/reservationHub';

  // Observables pour les différents événements
  public seatReserved$ = new Subject<SeatUpdate>();
  public seatPaid$ = new Subject<SeatUpdate>();
  public seatCancelled$ = new Subject<SeatUpdate>();
  public connectionStatus$ = new Subject<string>();

  constructor() { }

  /**
   * Démarrer la connexion SignalR
   */
  public async startConnection(): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      console.log('SignalR déjà connecté');
      return;
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000])
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Gérer la reconnexion
    this.hubConnection.onreconnecting((error) => {
      console.warn('SignalR reconnexion en cours...', error);
      this.connectionStatus$.next('reconnecting');
    });

    this.hubConnection.onreconnected((connectionId) => {
      console.log('SignalR reconnecté !', connectionId);
      this.connectionStatus$.next('connected');
    });

    this.hubConnection.onclose((error) => {
      console.error('❌ SignalR connexion fermée', error);
      this.connectionStatus$.next('disconnected');
    });

    try {
      await this.hubConnection.start();
      console.log('✅ SignalR connecté !', this.hubConnection.connectionId);
      this.connectionStatus$.next('connected');

      // Enregistrer les listeners
      this.registerListeners();
    } catch (err) {
      console.error('❌ Erreur connexion SignalR:', err);
      this.connectionStatus$.next('error');
      throw err;
    }
  }

  /**
   * Enregistrer les listeners pour les événements SignalR
   */
  private registerListeners(): void {
    if (!this.hubConnection) return;

    this.hubConnection.off('SeatReserved');
    this.hubConnection.off('SeatPaid');
    this.hubConnection.off('SeatCancelled');


    // Écouter l'événement "SeatReserved"
    this.hubConnection.on('SeatReserved', (eventId: number, seatId: number) => {
      console.log(`[SignalR] Siège ${seatId} réservé (Event ${eventId})`);
      this.seatReserved$.next({
        eventId,
        seatId,
        newState: 'reserved'
      });
    });

    // Écouter l'événement "SeatPaid"
    this.hubConnection.on('SeatPaid', (eventId: number, seatId: number) => {
      console.log(`💳 [SignalR] Siège ${seatId} payé (Event ${eventId})`);
      this.seatPaid$.next({
        eventId,
        seatId,
        newState: 'paid'
      });
    });

    // Écouter l'événement "SeatCancelled"
    this.hubConnection.on('SeatCancelled', (eventId: number, seatId: number) => {
      console.log(`❌ [SignalR] Siège ${seatId} annulé (Event ${eventId})`);
      this.seatCancelled$.next({
        eventId,
        seatId,
        newState: 'available'
      });
    });
  }

  /**
   * Arrêter la connexion SignalR
   */
  public async stopConnection(): Promise<void> {
    if (this.hubConnection) {
      try {
        await this.hubConnection.stop();
        console.log('🔌 SignalR déconnecté');
        this.connectionStatus$.next('disconnected');
      } catch (err) {
        console.error('❌ Erreur déconnexion SignalR:', err);
      }
    }
  }

  /**
   * Obtenir l'état de la connexion
   */
  public getConnectionState(): string {
    if (!this.hubConnection) return 'disconnected';
    return this.hubConnection.state;
  }

  /**
   * S'abonner aux événements de réservation de sièges
   */
  public onSeatReserved() {
    return this.seatReserved$.asObservable();
  }

  /**
   * S'abonner aux événements de paiement de sièges
   */
  public onSeatPaid() {
    return this.seatPaid$.asObservable();
  }

  /**
   * S'abonner aux événements d'annulation de sièges
   */
  public onSeatCancelled() {
    return this.seatCancelled$.asObservable();
  }

  /**
   * S'abonner aux changements d'état de connexion
   */
  public onConnectionStatusChange() {
    return this.connectionStatus$.asObservable();
  }
}
