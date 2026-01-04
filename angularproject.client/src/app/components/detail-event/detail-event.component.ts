import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '@services/auth.service'
import { forkJoin, Subscription } from 'rxjs';  // ← AJOUTER Subscription
import { SignalrService, SeatUpdate } from '@services/signalr.service';  // ← AJOUTER
interface User {
  id?: number;
  username: string;
  emailAddress: string;
  password?: string;
  givenName?: string;
  surname?: string;
  role?: string;
}
interface Seat {
  id: number;
  number: number;
  range: number;
  state: string;
  price: number;
  eventId: number;
}

interface Stadium {
  id: number;
  name: string;
  capacity: number;
  tarifZone: string;
  length: number;
  width: number;
}

interface Event {
  id: number;
  name: string;
  date: string;
  description: string;
  stadiumId: number;
  stadium?: Stadium;
}

interface Reservation {
  date: string;
  state: string;
  userId: number;
  seatId: number;
  eventId: number;
}

interface GridCell {
  isEmpty: boolean;
  seat?: Seat;
}

// Interface pour les zones tarifaires
interface PriceOption {
  value: number;
  label: string;
  color: string;
}

interface TarifZone {
  zones: PriceOption[];
}


@Component({
  selector: 'app-detail-event',
  templateUrl: './detail-event.component.html',
  styleUrls: ['./detail-event.component.css']
})
export class DetailEventComponent implements OnInit, OnDestroy {
  event: Event | null = null;
  stadium: Stadium | null = null;
  seats: Seat[] = [];
  seatsGrid: GridCell[][] = [];
  selectedSeats: Seat[] = [];
  isLoading = false;
  message = '';

  eventId: number = 0;
  stadiumId: number = 0;
  currentUser: User | null = null;

  reservations: Reservation[] = [];

  priceOptions: PriceOption[] = [];

  // Variables SignalR
  private signalrSubscriptions: Subscription[] = [];
  public isSignalRConnected = false;


  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private authService: AuthService,
    private signalrService: SignalrService
  ) { }

  async ngOnInit(): Promise<void> {

    try {
      this.currentUser = await this.http.get<User>('/api/User/current').toPromise() || null;
      console.log('🔵 Utilisateur chargé:', this.currentUser);
      console.log('🔵 User ID:', this.currentUser?.id);
    } catch (error) {
      console.error('❌ Erreur chargement utilisateur:', error);
    }


    this.route.queryParams.subscribe(params => {
      this.eventId = +params['eventId'] || 0;
      this.stadiumId = +params['stadiumId'] || 0;
      console.log('📋 Event ID:', this.eventId, 'Stadium ID:', this.stadiumId);

      if (this.eventId && this.stadiumId) {
        this.loadEventDetails();
      }
    });

    try {
      await this.signalrService.startConnection();
      this.isSignalRConnected = true;
      console.log('✅ SignalR connecté dans DetailEventComponent');
      this.subscribeToSignalREvents();
    } catch (error) {
      console.error('❌ Erreur connexion SignalR:', error);
      this.isSignalRConnected = false;
    }
  }

  //////////
  private subscribeToSignalREvents(): void {
    console.log('Abonnement aux événements SignalR...');

    // Écouter les réservations
    const reservedSub = this.signalrService.seatReserved$.subscribe(
      (update: SeatUpdate) => {
        console.log('[SignalR] Siège réservé reçu:', update);

        // Vérifier si c'est pour notre événement
        if (update.eventId === this.eventId) {
          this.updateSeatStateRealtime(update.seatId, 'reserved');
        }
      }
    );

    // Écouter les paiements
    const paidSub = this.signalrService.seatPaid$.subscribe(
      (update: SeatUpdate) => {
        console.log('💳 [SignalR] Siège payé reçu:', update);

        if (update.eventId === this.eventId) {
          this.updateSeatStateRealtime(update.seatId, 'paid');
        }
      }
    );

    // Écouter les annulations
    const cancelledSub = this.signalrService.seatCancelled$.subscribe(
      (update: SeatUpdate) => {
        console.log('❌ [SignalR] Siège annulé reçu:', update);

        if (update.eventId === this.eventId) {
          this.updateSeatStateRealtime(update.seatId, 'available');
        }
      }
    );

    // Stocker les subscriptions pour les nettoyer plus tard
    this.signalrSubscriptions.push(reservedSub, paidSub, cancelledSub);
  }

  // Méthode pour mettre à jour un siège en temps réel
  private updateSeatStateRealtime(seatId: number, newState: string): void {
    console.log(`🔄 Mise à jour temps réel: Siège ${seatId} → ${newState}`);

    // 1. Trouver le siège dans la liste
    const seat = this.seats.find(s => s.id === seatId);

    if (seat) {
      console.log(`   Ancien état: ${seat.state}`);
      seat.state = newState;
      console.log(`   Nouvel état: ${seat.state}`);

      // 2. Si le siège était sélectionné et n'est plus disponible, le désélectionner
      if (newState !== 'available') {
        const selectedIndex = this.selectedSeats.findIndex(s => s.id === seatId);
        if (selectedIndex > -1) {
          console.log(`   ⚠️ Siège désélectionné car plus disponible`);
          this.selectedSeats.splice(selectedIndex, 1);
        }
      }

    } else {
      console.warn(`   ⚠️ Siège ${seatId} non trouvé dans la liste`);
    }
  }

  // ✨ AJOUTER : Nettoyer les subscriptions à la destruction du composant
  ngOnDestroy(): void {
    console.log('🧹 Nettoyage des subscriptions SignalR');

    // Désabonner de tous les événements
    this.signalrSubscriptions.forEach(sub => sub.unsubscribe());

    // Optionnel : Arrêter la connexion SignalR
    // (décommenter si tu veux fermer la connexion en quittant la page)
    // this.signalrService.stopConnection();
  }

  ////////

  loadEventDetails() {
    console.log('📥 Chargement des détails...');
    this.isLoading = true;

    Promise.all([
      this.http.get<Event>(`/api/Event/${this.eventId}`).toPromise(),
      this.http.get<Stadium>(`/api/Stadium/${this.stadiumId}`).toPromise(),
      this.http.get<Seat[]>('/api/Seat/list').toPromise(),
      this.http.get<Reservation[]>('/api/Reservation/list').toPromise()
    ]).then(([event, stadium, allSeats, allReservations]) => {
      this.event = event || null;
      this.stadium = stadium || null;
      this.seats = (allSeats || []).filter(seat => seat.eventId === this.eventId);
      this.reservations = (allReservations || []).filter(r => r.eventId === this.eventId);
      console.log(`✅ ${this.seats.length} sièges chargés pour l'événement ${this.eventId}`);
      this.loadPriceOptionsFromStadium();
      this.organizeSeatsInGrid();
      this.isLoading = false;
    }).catch(error => {
      console.error('❌ Erreur chargement:', error);
      this.message = 'Erreur lors du chargement des données';
      this.isLoading = false;
    });
  }

  loadPriceOptionsFromStadium() {
    if (!this.stadium) {
      return;
    }

    try {
      const tarifZone: TarifZone = JSON.parse(this.stadium.tarifZone);

      if (tarifZone && tarifZone.zones && Array.isArray(tarifZone.zones)) {
        this.priceOptions = tarifZone.zones;
        console.log('🎨 Zones tarifaires chargées:', this.priceOptions);
      } else {
        console.error('Format tarifZone invalide:', this.stadium.tarifZone);
        this.setDefaultPriceOptions();
      }
    } catch (error) {
      console.error('Erreur lors du parsing du tarifZone:', error);
      this.setDefaultPriceOptions();
    }
  }

  setDefaultPriceOptions() {
    this.priceOptions = [
      { value: 50, label: '50€ - Économique', color: '#90ee90' },
      { value: 75, label: '75€ - Standard', color: '#ffd700' },
      { value: 100, label: '100€ - Premium', color: '#ff8c00' },
      { value: 150, label: '150€ - VIP', color: '#ff6347' }
    ];
  }



  organizeSeatsInGrid() {
    if (!this.stadium) {
      console.error('❌ Stadium non défini');
      return;
    }

    const stadiumWidth = this.stadium.width; // ← Récupérer la largeur
    const seatsByRange = new Map<number, Seat[]>(); // ← Grouper par rangée

    // 1. Grouper les sièges par rangée
    this.seats.forEach(seat => {
      if (!seatsByRange.has(seat.range)) {
        seatsByRange.set(seat.range, []);
      }
      seatsByRange.get(seat.range)!.push(seat);
    });

    // 2. Trier les rangées
    const ranges = Array.from(seatsByRange.keys()).sort((a, b) => a - b);

    // 3. Pour chaque rangée, créer la grille complète
    this.seatsGrid = ranges.map(range => {
      const rangeSeats = seatsByRange.get(range)!;
      const gridRow: GridCell[] = [];

      // Créer toutes les colonnes (avec espaces)
      for (let col = 1; col <= stadiumWidth; col++) {
        const seatAtPosition = rangeSeats.find(seat => seat.number === col);

        if (seatAtPosition) {
          gridRow.push({ isEmpty: false, seat: seatAtPosition });
        } else {
          gridRow.push({ isEmpty: true });
        }
      }

      return gridRow;
    });

    console.log(`📊 ${this.seatsGrid.length} rangées organisées avec espaces`);
  }

  toggleSeatSelection(seat: Seat) {
    if (seat.state !== 'available') {
      console.warn('⚠️ Siège non disponible:', seat.state);
      return;
    }

    const index = this.selectedSeats.findIndex(s => s.id === seat.id);

    if (index > -1) {
      this.selectedSeats.splice(index, 1);
      console.log('➖ Siège désélectionné. Total:', this.selectedSeats.length);
    } else {
      this.selectedSeats.push(seat);
      console.log('➕ Siège sélectionné. Total:', this.selectedSeats.length);
    }
  }

  isSeatSelected(seat: Seat): boolean {
    return this.selectedSeats.some(s => s.id === seat.id);
  }

  getSeatClass(seat: Seat): string {
    if (this.isSeatSelected(seat)) {
      return 'seat selected';
    }

    switch (seat.state.toLowerCase()) {
      case 'reserved':
        return 'seat reserved';
      case 'paid':
        return 'seat occupied';
      case 'available':
        return 'seat available';
      default:
        return 'seat';
    }
  }

  getSeatStyle(seat: Seat): any {
    if (this.isSeatSelected(seat)) {
      return {};  // ← Ne rien retourner, laisser le CSS appliquer le bleu
    }
    // Appliquer la couleur tarifaire UNIQUEMENT si le siège est disponible
    if (seat.state.toLowerCase() === 'available') {
      const priceOption = this.priceOptions.find(p => p.value === seat.price);
      if (priceOption) {
        return {
          'background-color': priceOption.color,
          'border-color': priceOption.color
        };
      }
    }

    // Sinon, laisser le CSS gérer (reserved, paid, occupied)
    return {};
  }

  getTotalPrice(): number {
    return this.selectedSeats.reduce((total, seat) => total + seat.price, 0);
  }

  reserveSeats() {
    console.log('🎫 === DÉBUT RÉSERVATION ===');
    console.log('📋 Sièges sélectionnés:', this.selectedSeats);

    if (this.selectedSeats.length === 0) {
      console.log('⚠️ Aucun siège sélectionné');
      this.message = '⚠️ Veuillez sélectionner au moins un siège';
      setTimeout(() => this.message = '', 3000);
      return;
    }

    if (!this.currentUser?.id || !this.currentUser) {
      console.log('⚠️ Utilisateur non connecté');
      this.message = '❌ Vous devez être connecté pour réserver';
      setTimeout(() => this.message = '', 3000);
      return;
    }

    console.log(`✅ Validations OK - Réservation de ${this.selectedSeats.length} siège(s)`);

    this.isLoading = true;
    this.message = '⏳ Réservation en cours...';

    // Créer un tableau de toutes les requêtes
    const allRequests: any[] = [];

    this.selectedSeats.forEach((seat, index) => {
      console.log(`📝 Préparation siège ${index + 1}/${this.selectedSeats.length}:`, {
        seatId: seat.id,
        userId: this.currentUser!.id,
        eventId: this.eventId
      });

      // 1. Créer la réservation
      const reservation: Reservation = {
        date: new Date().toISOString(),
        state: 'confirmed',
        userId: this.currentUser!.id!,
        seatId: seat.id,
        eventId: this.eventId
      };

      console.log(`   📄 Réservation à créer:`, reservation);
      allRequests.push(this.http.post('/api/Reservation', reservation));

      // 2. Mettre à jour le siège
      const updatedSeat = { ...seat, state: 'reserved' };
      console.log(`   🪑 Siège à mettre à jour:`, { id: seat.id, newState: 'reserved' });
      allRequests.push(this.http.put(`/api/Seat/${seat.id}`, updatedSeat));
    });

    console.log(`🚀 Envoi de ${allRequests.length} requête(s) en parallèle...`);

    // Exécuter toutes les requêtes en parallèle avec forkJoin
    forkJoin(allRequests).subscribe({
      next: (results) => {
        console.log('✅ === SUCCÈS ===');
        console.log('📊 Résultats:', results);

        const count = this.selectedSeats.length;
        const total = this.getTotalPrice();

        this.message = `✅ ${count} siège(s) réservé(s) avec succès ! Total: ${total}€`;
        this.selectedSeats = [];
        this.isLoading = false;

        console.log('🔄 Rechargement des données...');
        this.loadEventDetails();

        setTimeout(() => this.message = '', 5000);
      },
      error: (error) => {
        console.error('❌ === ERREUR ===');
        console.error('📄 Status:', error.status);
        console.error('📄 Message:', error.message);
        console.error('📄 Error:', error.error);

        console.error('📄 Détails complets:', error);

        this.isLoading = false;

        if (error.status === 400) {
          this.message = '❌ Un ou plusieurs sièges sont invalides (400)';
        } else if (error.status === 401) {
          this.message = '❌ Non autorisé (401)';
        } else if (error.status === 404) {
          this.message = '❌ Un ou plusieurs sièges non trouvés (404)';
        } else if (error.status === 500) {
          this.message = '❌ Erreur serveur (500)';
        } else {
          this.message = `❌ Erreur lors de la réservation (${error.status || 'inconnue'})`;
        }

        console.log('🔄 Rechargement après erreur...');
        setTimeout(() => this.loadEventDetails(), 2000);
        setTimeout(() => this.message = '', 5000);
      }
    });
  }

  clearSelection() {
    console.log('🔄 Annulation de la sélection');
    this.selectedSeats = [];
  }
}
