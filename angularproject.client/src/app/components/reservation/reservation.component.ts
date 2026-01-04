import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import jsPDF from 'jspdf';

interface User {
  id?: number;
  username: string;
  emailAddress: string;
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

interface Event {
  id: number;
  name: string;
  date: string;
  description: string;
  stadiumId: number;
}

interface Reservation {
  id: number;
  date: string;
  state: string;
  userId: number;
  seatId: number;
  eventId: number;
  seat?: Seat;
  event?: Event;
}

interface Paiement {
  id?: number;
  reference: string;
  price: number;
  statut: string;
  reservationId: number;
}

// Interface pour grouper les réservations par événement
interface ReservationGroup {
  event: Event;
  reservations: Reservation[];
  totalPrice: number;
  hasPendingPayment: boolean;
}

@Component({
  selector: 'app-reservation',
  templateUrl: './reservation.component.html',
  styleUrls: ['./reservation.component.css']
})
export class ReservationComponent implements OnInit {
  currentUser: User | null = null;
  reservations: Reservation[] = [];
  reservationGroups: ReservationGroup[] = [];
  isLoading = false;
  message = '';
  processingPayment = false;

  // Variables pour le modal de paiement
  showPaymentModal = false;
  selectedGroup: ReservationGroup | null = null;

  // Variables pour le QR code
  qrCodeGenerated = false;
  qrCodeUrl = '';
  paymentReference = '';

  constructor(
    private http: HttpClient,
    private router: Router
  ) { }

  async ngOnInit(): Promise<void> {
    // Charger l'utilisateur actuel
    try {
      this.currentUser = await this.http.get<User>('/api/User/current').toPromise() || null;
      console.log('🔵 Utilisateur connecté:', this.currentUser);

      if (this.currentUser?.id) {
        this.loadMyReservations();
      } else {
        this.message = '❌ Vous devez être connecté pour voir vos réservations';
        setTimeout(() => this.router.navigate(['/login']), 2000);
      }
    } catch (error) {
      console.error('❌ Erreur chargement utilisateur:', error);
      this.message = '❌ Erreur de connexion';
    }
  }

  loadMyReservations() {
    this.isLoading = true;
    console.log('📥 Chargement des réservations...');

    // Charger toutes les réservations de l'utilisateur
    this.http.get<Reservation[]>('/api/Reservation/list').subscribe({
      next: (allReservations) => {
        // Filtrer pour ne garder que :
        // 1. Les réservations de l'utilisateur connecté
        // 2. Les réservations NON payées (état = 'confirmed')
        this.reservations = allReservations.filter(r => r.userId === this.currentUser?.id && r.state === 'confirmed');

        console.log(`✅ ${this.reservations.length} réservation(s) en attente de paiement`);

        // Charger les détails complets (sièges et événements)
        this.loadReservationDetails();
      },
      error: (error) => {
        console.error('❌ Erreur chargement réservations:', error);
        this.message = 'Erreur lors du chargement des réservations';
        this.isLoading = false;
      }
    });
  }

  async loadReservationDetails() {
    // Charger tous les sièges et événements
    try {
      const [seats, events] = await Promise.all([
        this.http.get<Seat[]>('/api/Seat/list').toPromise(),
        this.http.get<Event[]>('/api/Event/list').toPromise()
      ]);

      // Enrichir les réservations avec les détails
      this.reservations.forEach(reservation => {
        reservation.seat = seats?.find(s => s.id === reservation.seatId);
        reservation.event = events?.find(e => e.id === reservation.eventId);
      });

      // Grouper par événement
      this.groupReservationsByEvent();

      this.isLoading = false;
    } catch (error) {
      console.error('❌ Erreur chargement détails:', error);
      this.isLoading = false;
    }
  }

  groupReservationsByEvent() {
    const eventMap = new Map<number, ReservationGroup>();

    this.reservations.forEach(reservation => {
      if (reservation.event) {
        const eventId = reservation.event.id;

        if (!eventMap.has(eventId)) {
          eventMap.set(eventId, {
            event: reservation.event,
            reservations: [],
            totalPrice: 0,
            hasPendingPayment: false
          });
        }

        const group = eventMap.get(eventId)!;
        group.reservations.push(reservation);
        group.totalPrice += reservation.seat?.price || 0;

        // Si au moins une réservation est "confirmed" (non payée), on peut payer
        if (reservation.state === 'confirmed') {
          group.hasPendingPayment = true;
        }
      }
    });

    this.reservationGroups = Array.from(eventMap.values());

    // Trier par date d'événement (les plus récents en premier)
    this.reservationGroups.sort((a, b) => {
      return new Date(b.event.date).getTime() - new Date(a.event.date).getTime();
    });

    console.log('📊 Réservations en attente de paiement:', this.reservationGroups);
  }

  // Ouvrir le modal de paiement
  openPaymentModal(group: ReservationGroup) {
    this.selectedGroup = group;
    this.showPaymentModal = true;
    this.generateQRCode(); // Générer automatiquement le QR code
  }

  // Fermer le modal
  closePaymentModal() {
    this.showPaymentModal = false;
    this.selectedGroup = null;
    this.qrCodeGenerated = false;
    this.qrCodeUrl = '';
    this.paymentReference = '';
  }

  // Générer un QR code
  generateQRCode() {
    if (!this.selectedGroup) return;

    const amount = this.selectedGroup.totalPrice;
    this.paymentReference = `PAY-${Date.now()}-${this.selectedGroup.event.id}-${this.currentUser?.id}`;

    // Générer le QR code via une API publique
    this.qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=PAYMENT:${this.paymentReference}:${amount}EUR`;
    this.qrCodeGenerated = true;
  }

  // Valider le paiement par QR code
  validateQRPayment() {
    if (!this.qrCodeGenerated) {
      this.message = '❌ Veuillez générer le QR code';
      setTimeout(() => this.message = '', 3000);
      return;
    }

    this.processPayment();
  }

  // Traiter le paiement
  processPayment() {
    if (!this.selectedGroup || this.processingPayment) {
      console.log('❌ Impossible de traiter le paiement - selectedGroup ou processingPayment est invalide');
      return;
    }

    console.log('=== DÉBUT DU PAIEMENT ===');
    console.log(`💳 Méthode: QR Code`);
    console.log(`🎫 Événement: ${this.selectedGroup.event.name}`);
    console.log(`💰 Montant total: ${this.selectedGroup.totalPrice}€`);
    console.log(`📊 Nombre de réservations: ${this.selectedGroup.reservations.length}`);
    console.log(`📝 Référence: ${this.paymentReference}`);

    this.processingPayment = true;
    this.message = `⏳ Traitement du paiement via QR Code...`;

    // ⚠️ IMPORTANT: Sauvegarder les références AVANT de fermer le modal
    const groupToProcess = this.selectedGroup;
    const reference = this.paymentReference;
    const qrCodeUrl = this.qrCodeUrl;

    // Fermer le modal
    this.closePaymentModal();

    // Appeler la logique de paiement backend avec les références sauvegardées
    this.executePayment(groupToProcess, reference, qrCodeUrl);
  }

  // Générer et télécharger le PDF de paiement
  private generatePaymentPDF(group: ReservationGroup, reference: string, qrCodeUrl: string) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 20;

    // En-tête
    doc.setFillColor(41, 128, 185);
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('RECU DE PAIEMENT', pageWidth / 2, 25, { align: 'center' });

    // Réinitialiser la couleur du texte
    doc.setTextColor(0, 0, 0);
    yPosition = 50;

    // Informations du paiement (colonne gauche)
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Informations du paiement', 20, yPosition);
    yPosition += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    const paymentDate = new Date().toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    doc.text(`Date du paiement: ${paymentDate}`, 20, yPosition);
    yPosition += 7;
    doc.text(`Reference: ${reference}`, 20, yPosition);
    yPosition += 7;
    doc.text(`Methode: Paiement par QR Code`, 20, yPosition);
    yPosition += 7;
    doc.text(`Statut: Paiement complete`, 20, yPosition);

    // QR Code (colonne droite) - ajout du QR code de paiement
    const qrSize = 50; // Taille du QR code dans le PDF
    const qrX = pageWidth - qrSize - 20; // Position X (à droite)
    const qrY = 50; // Position Y (aligné avec les infos de paiement)

    // Ajouter le QR code au PDF
    doc.addImage(qrCodeUrl, 'PNG', qrX, qrY, qrSize, qrSize);

    // Ajouter un label sous le QR code
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('QR Code de paiement', qrX + (qrSize / 2), qrY + qrSize + 5, { align: 'center' });

    // Réinitialiser la couleur du texte
    doc.setTextColor(0, 0, 0);

    yPosition += 15;

    // Informations client
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Informations client', 20, yPosition);
    yPosition += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Nom: ${this.currentUser?.givenName || ''} ${this.currentUser?.surname || ''}`, 20, yPosition);
    yPosition += 7;
    doc.text(`Email: ${this.currentUser?.emailAddress || ''}`, 20, yPosition);
    yPosition += 15;

    // Détails de l'événement
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Details de l\'evenement', 20, yPosition);
    yPosition += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Evenement: ${group.event.name}`, 20, yPosition);
    yPosition += 7;

    const eventDate = new Date(group.event.date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    doc.text(`Date de l'evenement: ${eventDate}`, 20, yPosition);
    yPosition += 7;
    doc.text(`Description: ${group.event.description}`, 20, yPosition);
    yPosition += 15;

    // Tableau des sièges
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Sieges reserves', 20, yPosition);
    yPosition += 10;

    // En-tête du tableau
    doc.setFillColor(230, 230, 230);
    doc.rect(20, yPosition - 5, pageWidth - 40, 8, 'F');
    doc.setFontSize(9);
    doc.text('Rangee', 25, yPosition);
    doc.text('Siege', 60, yPosition);
    doc.text('Prix', pageWidth - 35, yPosition);
    yPosition += 10;

    // Lignes du tableau
    doc.setFont('helvetica', 'normal');
    group.reservations.forEach((reservation, index) => {
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = 20;
      }

      if (index % 2 === 0) {
        doc.setFillColor(250, 250, 250);
        doc.rect(20, yPosition - 5, pageWidth - 40, 8, 'F');
      }

      doc.text(`${reservation.seat?.range || '-'}`, 25, yPosition);
      doc.text(`${reservation.seat?.number || '-'}`, 60, yPosition);
      doc.text(`${reservation.seat?.price || 0} EUR`, pageWidth - 35, yPosition);
      yPosition += 8;
    });

    // Total
    yPosition += 10;
    doc.setFillColor(41, 128, 185);
    doc.rect(20, yPosition - 5, pageWidth - 40, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('TOTAL', 25, yPosition);
    doc.text(`${group.totalPrice} EUR`, pageWidth - 35, yPosition);

    // Pied de page
    doc.setTextColor(128, 128, 128);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    const footerText = 'Merci pour votre achat - HELB Ticket System';
    doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });

    // Télécharger le PDF
    const fileName = `Recu_Paiement_${reference}.pdf`;
    doc.save(fileName);
    console.log(`📄 PDF généré et téléchargé: ${fileName}`);
  }

  // Logique de paiement backend (exécution réelle)
  private executePayment(group: ReservationGroup, reference: string, qrCodeUrl: string) {
    console.log('🚀 executePayment() appelée');
    console.log('👤 Current user:', this.currentUser);
    console.log('📝 Référence de paiement:', reference);
    console.log('📱 QR Code URL:', qrCodeUrl);

    // Pour chaque réservation de l'événement, créer un paiement
    const paiementPromises = group.reservations.map(reservation => {
      const paiement: Paiement = {
        reference: reference,
        price: reservation.seat?.price || 0,
        statut: 'completed', 
        reservationId: reservation.id
      };

      console.log('💳 Création paiement pour réservation:', reservation.id, paiement);
      return this.http.post('/api/Paiement', paiement).toPromise();
    });

    console.log(`📤 Envoi de ${paiementPromises.length} requête(s) de paiement à l'API...`);

    Promise.all(paiementPromises).then((paiementResults) => {
      console.log('✅ Paiement(s) créé(s) avec succès');
      console.log('📊 Résultats paiements:', paiementResults);

      // Créer un tableau pour TOUTES les mises à jour (réservations + sièges)
      const allUpdatePromises: any[] = [];

      group.reservations.forEach(reservation => {
        // 1️⃣ Mettre à jour l'état de la RÉSERVATION à "paid"
        const updatedReservation = {
          id: reservation.id,
          date: reservation.date,
          state: 'paid',
          userId: reservation.userId,
          seatId: reservation.seatId,
          eventId: reservation.eventId
        };

        allUpdatePromises.push(
          this.http.put(`/api/Reservation/${reservation.id}`, updatedReservation).toPromise()
        );

        // Mettre à jour l'état du SIÈGE à "paid"
        if (reservation.seat) {
          const updatedSeat = {
            ...reservation.seat,
            state: 'paid'  // ← Changement d'état du siège
          };

          allUpdatePromises.push(
            this.http.put(`/api/Seat/${reservation.seat.id}`, updatedSeat).toPromise()
          );
        }
      });

      console.log(`📤 Envoi de ${allUpdatePromises.length} requête(s) de mise à jour (réservations + sièges)...`);
      return Promise.all(allUpdatePromises);

    }).then((updateResults) => {
      console.log('✅ === RÉSERVATIONS MISES À JOUR ===');
      console.log('📊 Résultats mises à jour:', updateResults);

      this.message = `✅ Paiement de ${group.totalPrice}€ effectué avec succès !`;
      this.processingPayment = false;

      // Générer et télécharger le PDF de paiement
      this.generatePaymentPDF(group, reference, qrCodeUrl);

      // Recharger les réservations
      setTimeout(() => {
        console.log('🔄 Rechargement des réservations...');
        this.loadMyReservations();
        this.message = '';
      }, 2000);
    }).catch(error => {
      console.error('❌ === ERREUR DÉTAILLÉE ===');
      console.error('📄 Type d\'erreur:', error.constructor.name);
      console.error('📄 Status:', error.status);
      console.error('📄 Message:', error.message);
      console.error('📄 Error object:', error.error);
      console.error('📄 Détails complets:', error);

      this.message = '❌ Erreur lors du paiement. Veuillez réessayer.';
      this.processingPayment = false;

      setTimeout(() => this.message = '', 5000);
    });
  }

  cancelReservation(reservation: Reservation) {
    if (!confirm(`Voulez-vous vraiment annuler la réservation pour le siège ${reservation.seat?.number} ?`)) {
      return;
    }

    console.log('🗑️ Annulation de la réservation:', reservation.id);

    // Supprimer la réservation
    this.http.delete(`/api/Reservation/${reservation.id}`).subscribe({
      next: () => {
        // Remettre le siège en état "available"
        if (reservation.seat) {
          const updatedSeat = { ...reservation.seat, state: 'available' };
          this.http.put(`/api/Seat/${reservation.seat.id}`, updatedSeat).subscribe({
            next: () => {
              this.message = '✅ Réservation annulée avec succès';
              this.loadMyReservations();
              setTimeout(() => this.message = '', 3000);
            },
            error: (error) => {
              console.error('❌ Erreur mise à jour siège:', error);
            }
          });
        }
      },
      error: (error) => {
        console.error('❌ Erreur annulation réservation:', error);
        this.message = '❌ Erreur lors de l\'annulation';
        setTimeout(() => this.message = '', 3000);
      }
    });
  }

  getReservationStateLabel(state: string): string {
    switch (state.toLowerCase()) {
      case 'confirmed':
        return '⏳ En attente de paiement';
      case 'paid':
        return '✅ Payé';
      case 'cancelled':
        return '❌ Annulé';
      default:
        return state;
    }
  }

  getReservationStateClass(state: string): string {
    switch (state.toLowerCase()) {
      case 'confirmed':
        return 'state-pending';
      case 'paid':
        return 'state-paid';
      case 'cancelled':
        return 'state-cancelled';
      default:
        return '';
    }
  }
}
