import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

export interface PriceOption {
  value: number;
  label: string;
  color: string;
}

export interface TarifZone {
  zones: PriceOption[];
}

interface Seat {
  id?: number;
  number: number;
  range: number;
  state: string;
  price: number;
  eventId: number;
}

interface Stadium {
  id?: number;
  name: string;
  capacity: number;
  tarifZone: string; // JSON string qui sera parsé
  length: number;
  width: number;
}

interface Event {
  id?: number;
  name: string;
  date: string;  // Format ISO string pour la transmission
  description: string;
  stadiumId: number;
  stadium?: Stadium;
}

interface GridCell {
  row: number;
  col: number;
  hasSeat: boolean;
  seatId?: number;
  seatNumber?: number;
  price?: number;
  state?: string;
}

@Component({
  selector: 'app-edit-event',
  templateUrl: './edit-event.component.html',
  styleUrls: ['./edit-event.component.css']
})
export class EditEventComponent implements OnInit {
  eventForm!: FormGroup;
  eventId: number = 0;
  event: Event | null = null;
  stadium: Stadium | null = null;
  stadiums: Stadium[] = [];

  grid: GridCell[][] = [];
  existingSeats: Seat[] = [];
  showGrid = false;
  selectedPrice = 100;

  isLoading = false;
  successMessage = '';
  errorMessage = '';

  // priceOptions sera chargé dynamiquement depuis le stadium
  priceOptions: PriceOption[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private fb: FormBuilder
  ) { }

  ngOnInit(): void {
    // Récupérer l'ID de l'événement depuis l'URL
    this.route.params.subscribe(params => {
      this.eventId = +params['id'];
      if (this.eventId) {
        this.loadEvent();
      }
    });

    this.eventForm = this.fb.group({
      name: ['', [Validators.required]],
      date: ['', [Validators.required]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      stadiumId: [0, [Validators.required]],
      capacity: [{ value: 0, disabled: true }]
    });

    // Charger la liste des stadiums
    this.loadStadiums();
  }

  // Charger la liste des stadiums
  loadStadiums() {
    this.http.get<Stadium[]>('/api/Stadium/list').subscribe({
      next: (result) => {
        this.stadiums = result;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des stadiums:', error);
      }
    });
  }

  // Charger l'événement et ses sièges
  loadEvent() {
    this.isLoading = true;

    Promise.all([
      this.http.get<Event>(`/api/Event/${this.eventId}`).toPromise(),
      this.http.get<Seat[]>('/api/Seat/list').toPromise()
    ]).then(([event, allSeats]) => {
      this.event = event || null;

      if (this.event) {
        // Le backend renvoie date au format "YYYY-MM-DD"
        // Pour l'input datetime-local, on a besoin de "YYYY-MM-DDTHH:mm"
        const dateValue = this.event.date ? `${this.event.date}T00:00` : '';

        this.eventForm.patchValue({
          name: this.event.name,
          date: dateValue,
          description: this.event.description,
          stadiumId: this.event.stadiumId
        });

        // Charger le stadium de l'événement
        this.loadStadium(this.event.stadiumId);

        // Filtrer les sièges de cet événement
        this.existingSeats = (allSeats || []).filter(s => s.eventId === this.eventId);
      }

      this.isLoading = false;
    }).catch(error => {
      console.error('Erreur:', error);
      this.errorMessage = 'Erreur lors du chargement de l\'événement';
      this.isLoading = false;
    });
  }

  // Charger le stadium
  loadStadium(stadiumId: number) {
    this.http.get<Stadium>(`/api/Stadium/${stadiumId}`).subscribe({
      next: (stadium) => {
        this.stadium = stadium;
        // Charger les options de prix depuis le stadium
        this.loadPriceOptionsFromStadium();
        // Générer la grille avec les sièges existants ou une grille vide
        this.generateGridFromStadium();
      },
      error: (error) => {
        console.error('Erreur lors du chargement du stadium:', error);
      }
    });
  }

  // Changement de stadium
  onStadiumChange(event: any) {
    const newStadiumId = +event.target.value;
    if (newStadiumId) {
      this.loadStadium(newStadiumId);
      this.existingSeats = []; // Reset les sièges existants
    }
  }

  // Charger les options de prix depuis le tarifZone du stadium
  loadPriceOptionsFromStadium() {
    if (!this.stadium) {
      return;
    }

    try {
      // Parser le JSON du tarifZone
      const tarifZone: TarifZone = JSON.parse(this.stadium.tarifZone);

      if (tarifZone && tarifZone.zones && Array.isArray(tarifZone.zones)) {
        this.priceOptions = tarifZone.zones;

        // Définir le premier prix comme prix par défaut si disponible
        if (this.priceOptions.length > 0) {
          this.selectedPrice = this.priceOptions[0].value;
        }
      } else {
        console.error('Format tarifZone invalide:', this.stadium.tarifZone);
        // Fallback sur des valeurs par défaut
        this.setDefaultPriceOptions();
      }
    } catch (error) {
      console.error('Erreur lors du parsing du tarifZone:', error);
      // Fallback sur des valeurs par défaut
      this.setDefaultPriceOptions();
    }
  }

  // Valeurs par défaut en cas d'erreur
  setDefaultPriceOptions() {
    this.priceOptions = [
      { value: 50, label: '50€ - Économique', color: '#90ee90' },
      { value: 75, label: '75€ - Standard', color: '#ffd700' },
      { value: 100, label: '100€ - Premium', color: '#ff8c00' },
      { value: 150, label: '150€ - VIP', color: '#ff6347' }
    ];
    this.selectedPrice = 100;
  }

  // Générer la grille basée sur le stadium
  generateGridFromStadium() {
    if (!this.stadium) {
      return;
    }

    const length = this.stadium.length;
    const width = this.stadium.width;

    // Créer grille vide
    this.grid = [];
    for (let row = 0; row < length; row++) {
      const gridRow: GridCell[] = [];
      for (let col = 0; col < width; col++) {
        gridRow.push({
          row: row,
          col: col,
          hasSeat: false
        });
      }
      this.grid.push(gridRow);
    }

    // Remplir avec les sièges existants de l'événement
    this.existingSeats.forEach(seat => {
      const rowIndex = seat.range - 1; // range est 1-based

      if (this.grid[rowIndex]) {
        // Trouver la colonne correspondante (basé sur le numéro de siège)
        let colIndex = seat.number - 1;

        if (colIndex < this.grid[rowIndex].length) {
          this.grid[rowIndex][colIndex] = {
            row: rowIndex,
            col: colIndex,
            hasSeat: true,
            seatId: seat.id,
            seatNumber: seat.number,
            price: seat.price,
            state: seat.state
          };
        }
      }
    });

    this.showGrid = true;
    this.updateCapacity();
  }

  // Toggle une cellule
  toggleCell(cell: GridCell) {
    // Si on essaie d'ajouter un siège
    if (!cell.hasSeat) {
      // Vérifier si on n'a pas dépassé la capacité du stade
      const currentSeatCount = this.eventForm.get('capacity')?.value || 0;
      const stadiumCapacity = this.stadium?.capacity || 0;

      if (currentSeatCount >= stadiumCapacity) {
        this.errorMessage = `⚠️ Capacité maximale atteinte ! Le stade ne peut contenir que ${stadiumCapacity} sièges.`;
        setTimeout(() => this.errorMessage = '', 3000);
        return; // Bloquer l'ajout
      }
    }

    cell.hasSeat = !cell.hasSeat;

    if (cell.hasSeat) {
      cell.price = this.selectedPrice;
      cell.state = 'available';
    } else {
      delete cell.seatId;
      delete cell.seatNumber;
      delete cell.price;
      delete cell.state;
    }

    this.updateCapacity();
    this.assignSeatNumbers();
  }

  // Obtenir la couleur
  getCellColor(cell: GridCell): string {
    if (!cell.hasSeat) {
      return '#f0f0f0';
    }

    const priceOption = this.priceOptions.find(p => p.value === cell.price);
    return priceOption?.color || '#90ee90';
  }

  // Actions rapides
  fillAllCells() {
    const stadiumCapacity = this.stadium?.capacity || 0;
    let seatsPlaced = 0;

    // Parcourir la grille et placer des sièges jusqu'à atteindre la capacité
    for (let row of this.grid) {
      for (let cell of row) {
        if (seatsPlaced >= stadiumCapacity) {
          break; // Arrêter si capacité atteinte
        }

        if (!cell.hasSeat) {
          cell.hasSeat = true;
          cell.price = this.selectedPrice;
          cell.state = 'available';
          seatsPlaced++;
        }
      }

      if (seatsPlaced >= stadiumCapacity) {
        break; // Arrêter la boucle externe aussi
      }
    }

    this.updateCapacity();
    this.assignSeatNumbers();

    // Afficher un message si la capacité a été atteinte
    if (seatsPlaced >= stadiumCapacity) {
      this.errorMessage = `ℹ️ Capacité maximale atteinte ! ${stadiumCapacity} sièges placés sur ${this.grid.length * this.grid[0].length} emplacements disponibles.`;
      setTimeout(() => this.errorMessage = '', 4000);
    }
  }

  clearAllCells() {
    this.grid.forEach(row => {
      row.forEach(cell => {
        cell.hasSeat = false;
        delete cell.seatId;
        delete cell.seatNumber;
        delete cell.price;
        delete cell.state;
      });
    });
    this.updateCapacity();
  }

  fillRow(rowIndex: number) {
    const stadiumCapacity = this.stadium?.capacity || 0;
    const currentSeatCount = this.eventForm.get('capacity')?.value || 0;
    let seatsPlaced = 0;

    // Calculer combien de sièges on peut encore placer
    const remainingCapacity = stadiumCapacity - currentSeatCount;

    if (remainingCapacity <= 0) {
      this.errorMessage = `⚠️ Capacité maximale atteinte ! Le stade ne peut contenir que ${stadiumCapacity} sièges.`;
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }

    // Placer les sièges jusqu'à atteindre la capacité restante
    for (let cell of this.grid[rowIndex]) {
      if (seatsPlaced >= remainingCapacity) {
        break;
      }

      if (!cell.hasSeat) {
        cell.hasSeat = true;
        cell.price = this.selectedPrice;
        cell.state = 'available';
        seatsPlaced++;
      }
    }

    this.updateCapacity();
    this.assignSeatNumbers();

    // Afficher un message si on n'a pas pu remplir toute la rangée
    if (seatsPlaced < this.grid[rowIndex].filter(c => !c.hasSeat).length) {
      this.errorMessage = `ℹ️ Capacité maximale atteinte ! Seulement ${seatsPlaced} sièges ont été ajoutés.`;
      setTimeout(() => this.errorMessage = '', 3000);
    }
  }

  clearRow(rowIndex: number) {
    this.grid[rowIndex].forEach(cell => {
      cell.hasSeat = false;
      delete cell.seatId;
      delete cell.seatNumber;
      delete cell.price;
      delete cell.state;
    });
    this.updateCapacity();
  }

  assignSeatNumbers() {
    this.grid.forEach((row, rowIndex) => {
      row.forEach((cell, collIndex) => {
        if (cell.hasSeat) {
          cell.seatNumber = collIndex + 1;
        }
      });
    });
  }

  updateCapacity() {
    let count = 0;
    this.grid.forEach(row => {
      row.forEach(cell => {
        if (cell.hasSeat) count++;
      });
    });
    this.eventForm.patchValue({ capacity: count });
  }

  getRowSeatCount(rowIndex: number): number {
    return this.grid[rowIndex].filter(cell => cell.hasSeat).length;
  }

  // Soumettre les modifications
  onSubmit() {
    if (this.eventForm.invalid) {
      this.errorMessage = 'Veuillez remplir tous les champs correctement.';
      return;
    }

    if (!this.showGrid || this.grid.length === 0) {
      this.errorMessage = 'Veuillez configurer la disposition des sièges.';
      return;
    }

    const capacity = this.eventForm.get('capacity')?.value;
    const stadiumCapacity = this.stadium?.capacity || 0;

    if (capacity === 0) {
      this.errorMessage = 'Veuillez placer au moins un siège.';
      return;
    }

    // Vérifier que le nombre de sièges ne dépasse pas la capacité du stade
    if (capacity > stadiumCapacity) {
      this.errorMessage = `⚠️ Erreur : Vous avez placé ${capacity} sièges, mais le stade ne peut contenir que ${stadiumCapacity} sièges maximum.`;
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Préparer la date au format attendu par le backend (YYYY-MM-DD)
    const dateInput = this.eventForm.get('date')?.value;
    const dateOnly = dateInput ? dateInput.split('T')[0] : '';

    // Mettre à jour l'événement
    const updatedEvent: Event = {
      id: this.eventId,
      name: this.eventForm.get('name')?.value,
      date: dateOnly,
      description: this.eventForm.get('description')?.value,
      stadiumId: this.eventForm.get('stadiumId')?.value
    };

    this.http.put<Event>(`/api/Event/${this.eventId}`, updatedEvent).subscribe({
      next: () => {
        // Maintenant mettre à jour les sièges
        this.updateSeats();
      },
      error: (err) => {
        this.errorMessage = 'Erreur lors de la mise à jour de l\'événement.';
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  // Mettre à jour les sièges
  updateSeats() {
    // 1. Supprimer tous les anciens sièges de l'événement
    const deletePromises = this.existingSeats.map(seat =>
      this.http.delete(`/api/Seat/${seat.id}`).toPromise()
    );

    Promise.all(deletePromises).then(() => {
      // 2. Créer les nouveaux sièges
      const newSeats: Seat[] = [];

      this.grid.forEach((row, rowIndex) => {
        row.forEach((cell, colIndex) => {
          if (cell.hasSeat && cell.seatNumber && cell.price) {
            newSeats.push({
              number: colIndex + 1,
              range: rowIndex + 1,
              state: 'available',
              price: cell.price,
              eventId: this.eventId
            });
          }
        });
      });

      const createPromises = newSeats.map(seat =>
        this.http.post('/api/Seat', seat).toPromise()
      );

      return Promise.all(createPromises);
    }).then(() => {
      this.successMessage = `Événement mis à jour avec ${this.eventForm.get('capacity')?.value} sièges !`;
      this.isLoading = false;

      setTimeout(() => {
        this.router.navigate(['/event']);
      }, 2000);
    }).catch(error => {
      console.error('Erreur lors de la mise à jour des sièges:', error);
      this.errorMessage = 'Événement mis à jour mais erreur lors de la mise à jour des sièges';
      this.isLoading = false;
    });
  }
}
