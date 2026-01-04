import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

export interface PriceOption {
  value: number;
  label: string;
  color: string;
}

export interface TarifZone {
  zones: PriceOption[];
}

export interface Stadium {
  id: number;
  name: string;
  capacity: number;
  tarifZone: string; // JSON string qui sera parsé
  length: number;
  width: number;
}

interface Seat {
  number: number;
  range: number;
  state: string;
  price: number;
  eventId: number;
}

interface GridCell {
  row: number;
  col: number;
  hasSeat: boolean;
  seatNumber?: number;
  price?: number;
  state?: string;
}

@Component({
  selector: 'app-form-event',
  templateUrl: './form-event.component.html',
  styleUrls: ['./form-event.component.css']
})
export class FormEventComponent implements OnInit {
  eventForm!: FormGroup;
  stadiums: Stadium[] = [];
  selectedStadium: Stadium | null = null;

  // Grille de sièges
  grid: GridCell[][] = [];
  showGrid = false;
  selectedPrice = 100;

  isLoading = false;
  successMessage = '';
  errorMessage = '';

  // priceOptions sera chargé dynamiquement depuis le stadium
  priceOptions: PriceOption[] = [];

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Initialisation du formulaire
    this.eventForm = this.fb.group({
      name: ['', [Validators.required]],
      date: ['', [Validators.required]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      stadiumId: [0, [Validators.required]],
      capacity: [{ value: 0, disabled: true }]
    });

    // Charger la liste des stadiums
    this.getStadiums();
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

  // Quand l'utilisateur sélectionne un stade
  onStadiumChange(event: any) {
    const stadiumId = +event.target.value;

    if (stadiumId === 0) {
      this.showGrid = false;
      this.selectedStadium = null;
      this.grid = [];
      this.priceOptions = [];
      return;
    }

    // Charger les infos du stade sélectionné
    this.selectedStadium = this.stadiums.find(s => s.id === stadiumId) || null;

    if (this.selectedStadium) {
      this.loadPriceOptionsFromStadium();
      this.generateGrid();
    }
  }

  // Charger les options de prix depuis le tarifZone du stadium
  loadPriceOptionsFromStadium() {
    if (!this.selectedStadium) {
      return;
    }

    try {
      // Parser le JSON du tarifZone
      const tarifZone: TarifZone = JSON.parse(this.selectedStadium.tarifZone);

      if (tarifZone && tarifZone.zones && Array.isArray(tarifZone.zones)) {
        this.priceOptions = tarifZone.zones;

        // Définir le premier prix comme prix par défaut si disponible
        if (this.priceOptions.length > 0) {
          this.selectedPrice = this.priceOptions[0].value;
        }
      } else {
        console.error('Format tarifZone invalide:', this.selectedStadium.tarifZone);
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
  generateGrid() {
    if (!this.selectedStadium) {
      return;
    }

    const length = this.selectedStadium.length;
    const width = this.selectedStadium.width;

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

    this.showGrid = true;
    this.updateCapacity();
  }

  // Toggle une cellule
  toggleCell(cell: GridCell) {
    // Si on essaie d'ajouter un siège
    if (!cell.hasSeat) {
      // Vérifier si on n'a pas dépassé la capacité du stade
      const currentSeatCount = this.eventForm.get('capacity')?.value || 0;
      const stadiumCapacity = this.selectedStadium?.capacity || 0;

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
    const stadiumCapacity = this.selectedStadium?.capacity || 0;
    let seatsPlaced = 0;

    // Parcourir la grille et placer des sièges jusqu'à atteindre la capacité
    for (let row of this.grid) {
      for (let cell of row) {
        if (seatsPlaced >= stadiumCapacity) {
          break;
        }

        if (!cell.hasSeat) {
          cell.hasSeat = true;
          cell.price = this.selectedPrice;
          cell.state = 'available';
          seatsPlaced++;
        }
      }

      if (seatsPlaced >= stadiumCapacity) {
        break;
      }
    }

    this.updateCapacity();
    this.assignSeatNumbers();

    if (seatsPlaced >= stadiumCapacity) {
      this.errorMessage = `ℹ️ Capacité maximale atteinte ! ${stadiumCapacity} sièges placés.`;
      setTimeout(() => this.errorMessage = '', 4000);
    }
  }

  clearAllCells() {
    this.grid.forEach(row => {
      row.forEach(cell => {
        cell.hasSeat = false;
        delete cell.seatNumber;
        delete cell.price;
        delete cell.state;
      });
    });
    this.updateCapacity();
  }

  fillRow(rowIndex: number) {
    const stadiumCapacity = this.selectedStadium?.capacity || 0;
    const currentSeatCount = this.eventForm.get('capacity')?.value || 0;
    let seatsPlaced = 0;

    const remainingCapacity = stadiumCapacity - currentSeatCount;

    if (remainingCapacity <= 0) {
      this.errorMessage = `⚠️ Capacité maximale atteinte ! Le stade ne peut contenir que ${stadiumCapacity} sièges.`;
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }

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

    if (seatsPlaced < this.grid[rowIndex].filter(c => !c.hasSeat).length) {
      this.errorMessage = `ℹ️ Capacité maximale atteinte ! Seulement ${seatsPlaced} sièges ajoutés.`;
      setTimeout(() => this.errorMessage = '', 3000);
    }
  }

  clearRow(rowIndex: number) {
    this.grid[rowIndex].forEach(cell => {
      cell.hasSeat = false;
      delete cell.seatNumber;
      delete cell.price;
      delete cell.state;
    });
    this.updateCapacity();
  }

  assignSeatNumbers() {
    this.grid.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        if (cell.hasSeat) {
          cell.seatNumber = colIndex + 1;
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

  onSubmit() {
    if (this.eventForm.invalid) {
      this.errorMessage = 'Veuillez remplir tous les champs correctement.';
      return;
    }

    // Vérifier qu'un stade a été sélectionné
    if (!this.selectedStadium) {
      this.errorMessage = 'Veuillez sélectionner un stade.';
      return;
    }

    // Vérifier qu'au moins un siège a été placé
    const capacity = this.eventForm.get('capacity')?.value;
    if (capacity === 0) {
      this.errorMessage = 'Veuillez placer au moins un siège avant de créer l\'événement.';
      return;
    }

    // Vérifier que la capacité ne dépasse pas celle du stade
    const stadiumCapacity = this.selectedStadium?.capacity || 0;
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

    // Créer l'événement
    const newEvent = {
      name: this.eventForm.get('name')?.value,
      date: dateOnly,
      description: this.eventForm.get('description')?.value,
      stadiumId: this.eventForm.get('stadiumId')?.value
    };

    this.http.post<any>('/api/Event', newEvent).subscribe({
      next: (createdEvent) => {
        console.log('Événement créé:', createdEvent);

        // Maintenant créer les sièges
        if (createdEvent.id) {
          this.createSeats(createdEvent.id);
        } else {
          this.successMessage = 'Événement créé avec succès !';
          this.isLoading = false;

          setTimeout(() => {
            this.router.navigate(['/event']);
          }, 2000);
        }
      },
      error: (err) => {
        this.errorMessage = 'Erreur lors de la création de l\'événement.';
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  // Créer les sièges pour l'événement
  createSeats(eventId: number) {
    const newSeats: Seat[] = [];

    this.grid.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        if (cell.hasSeat && cell.seatNumber && cell.price) {
          newSeats.push({
            number: colIndex + 1,
            range: rowIndex + 1,
            state: 'available',
            price: cell.price,
            eventId: eventId
          });
        }
      });
    });

    console.log(`Création de ${newSeats.length} sièges pour l'événement ${eventId}`);

    const createPromises = newSeats.map(seat =>
      this.http.post('/api/Seat', seat).toPromise()
    );

    Promise.all(createPromises)
      .then(() => {
        this.successMessage = `Événement créé avec ${newSeats.length} sièges !`;
        this.isLoading = false;

        setTimeout(() => {
          this.router.navigate(['/event']);
        }, 2000);
      })
      .catch(error => {
        console.error('Erreur lors de la création des sièges:', error);
        this.errorMessage = 'Événement créé mais erreur lors de la création des sièges';
        this.isLoading = false;
      });
  }
}
