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

interface Stadium {
  id?: number;
  name: string;
  capacity: number;
  tarifZone: string; // JSON string
  length: number;
  width: number;
}

@Component({
  selector: 'app-form-stadium',
  templateUrl: './form-stadium.component.html',
  styleUrls: ['./form-stadium.component.css']
})
export class FormStadiumComponent implements OnInit {
  stadiumForm!: FormGroup;
  isLoading = false;
  successMessage = '';
  errorMessage = '';

  // Gestion des zones tarifaires
  priceOptions: PriceOption[] = [];
  showZoneEditor = false;

  // Couleurs prédéfinies pour sélection rapide
  predefinedColors = [
    '#90ee90', // Vert clair
    '#87ceeb', // Bleu ciel
    '#ffd700', // Or
    '#ff8c00', // Orange foncé
    '#ff6347', // Rouge tomate
    '#9370db', // Violet
    '#20b2aa', // Turquoise
    '#ff69b4', // Rose
    '#daa520', // Or foncé
    '#dc143c'  // Rouge foncé
  ];

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) { }

  ngOnInit(): void {
    console.log('form-stadium: ngOnInit() - initialisation du formulaire');

    // Initialiser avec des zones par défaut
    this.priceOptions = [
      { value: 50, label: '50€ - Économique', color: '#90ee90' },
      { value: 75, label: '75€ - Standard', color: '#ffd700' },
      { value: 100, label: '100€ - Premium', color: '#ff8c00' },
      { value: 150, label: '150€ - VIP', color: '#ff6347' }
    ];

    this.stadiumForm = this.fb.group({
      name: ['', [Validators.required]],
      capacity: [0, [Validators.required, Validators.min(1)]],
      length: [0, [Validators.required, Validators.min(1), Validators.max(100)]],
      width: [0, [Validators.required, Validators.min(1), Validators.max(100)]]
    });
  }

  // ========================================
  // GESTION DES ZONES TARIFAIRES
  // ========================================

  toggleZoneEditor() {
    this.showZoneEditor = !this.showZoneEditor;
  }

  addPriceZone() {
    const newZone: PriceOption = {
      value: 50,
      label: '50€ - Nouvelle zone',
      color: this.getRandomColor()
    };
    this.priceOptions.push(newZone);
  }

  removePriceZone(index: number) {
    if (this.priceOptions.length > 1) {
      this.priceOptions.splice(index, 1);
    } else {
      this.errorMessage = 'Vous devez garder au moins une zone tarifaire.';
      setTimeout(() => this.errorMessage = '', 3000);
    }
  }

  updateZoneValue(index: number, newValue: number) {
    this.priceOptions[index].value = newValue;
  }

  updateZoneLabel(index: number, newLabel: string) {
    this.priceOptions[index].label = newLabel;
  }

  updateZoneColor(index: number, newColor: string) {
    this.priceOptions[index].color = newColor;
  }

  getRandomColor(): string {
    return this.predefinedColors[Math.floor(Math.random() * this.predefinedColors.length)];
  }

  // Préconfigurations
  useEconomicConfig() {
    this.priceOptions = [
      { value: 30, label: '30€ - Debout', color: '#90ee90' },
      { value: 50, label: '50€ - Assis', color: '#ffd700' },
      { value: 80, label: '80€ - VIP', color: '#ff6347' }
    ];
  }

  useStandardConfig() {
    this.priceOptions = [
      { value: 50, label: '50€ - Économique', color: '#90ee90' },
      { value: 75, label: '75€ - Standard', color: '#ffd700' },
      { value: 100, label: '100€ - Premium', color: '#ff8c00' },
      { value: 150, label: '150€ - VIP', color: '#ff6347' }
    ];
  }

  usePremiumConfig() {
    this.priceOptions = [
      { value: 80, label: '80€ - Balcon', color: '#87ceeb' },
      { value: 120, label: '120€ - Parterre', color: '#ffd700' },
      { value: 200, label: '200€ - Loge VIP', color: '#ff8c00' },
      { value: 300, label: '300€ - Suite', color: '#dc143c' }
    ];
  }

  // ========================================
  // SOUMISSION DU FORMULAIRE
  // ========================================

  onSubmit() {
    console.log("form-stadium: onSubmit()");

    if (this.stadiumForm.invalid) {
      this.errorMessage = 'Veuillez remplir tous les champs correctement.';
      return;
    }

    // Valider les zones tarifaires
    if (this.priceOptions.length === 0) {
      this.errorMessage = 'Veuillez configurer au moins une zone tarifaire.';
      return;
    }

    for (let zone of this.priceOptions) {
      if (!zone.value || zone.value <= 0) {
        this.errorMessage = 'Toutes les zones doivent avoir un prix supérieur à 0.';
        return;
      }
      if (!zone.label || zone.label.trim() === '') {
        this.errorMessage = 'Toutes les zones doivent avoir un label.';
        return;
      }
      if (!zone.color || !zone.color.startsWith('#')) {
        this.errorMessage = 'Toutes les zones doivent avoir une couleur valide (format #RRGGBB).';
        return;
      }
    }

    const capacity = this.stadiumForm.get('capacity')?.value;
    const length = this.stadiumForm.get('length')?.value;
    const width = this.stadiumForm.get('width')?.value;
    const maxCapacity = length * width;

    if (capacity > maxCapacity) {
      this.errorMessage = `La capacité (${capacity}) ne peut pas dépasser la surface disponible (${maxCapacity} places = ${length} × ${width})`;
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Créer le JSON du tarifZone
    const tarifZone: TarifZone = {
      zones: this.priceOptions
    };
    const tarifZoneJson = JSON.stringify(tarifZone);

    // Créer le stadium
    const newStadium: Stadium = {
      name: this.stadiumForm.get('name')?.value,
      capacity: capacity,
      tarifZone: tarifZoneJson,
      length: length,
      width: width
    };

    console.log("Création du stadium:", newStadium);

    this.http.post<Stadium>('/api/Stadium', newStadium).subscribe({
      next: (createdStadium) => {
        console.log('Stadium créé:', createdStadium);
        this.successMessage = `Stade "${createdStadium.name}" créé avec succès !`;
        this.isLoading = false;

        setTimeout(() => {
          this.router.navigate(['/stadium']);
        }, 2000);
      },
      error: (err) => {
        this.errorMessage = 'Erreur lors de la création du stade.';
        console.error(err);
        this.isLoading = false;
      }
    });
  }
}
