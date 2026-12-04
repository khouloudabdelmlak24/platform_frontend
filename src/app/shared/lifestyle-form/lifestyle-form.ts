import { ChangeDetectorRef, Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LifestyleService } from '../../core/services/lifestyle';
import { ActivityLevel, AlcoholConsumption } from '../../core/models/lifestyle.model';

@Component({
  selector: 'app-lifestyle-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lifestyle-form.html',
  styleUrl: './lifestyle-form.css'
})
export class LifestyleForm implements OnChanges {

  @Input() patientId: number | null = null;

  smoking = false;
  physicalActivity: ActivityLevel | '' = '';
  alcoholConsumption: AlcoholConsumption | '' = '';
  diet = '';
  sleepDuration: number | null = null;

  configured = false;
  loaded = false;
  isSaving = false;
  error = '';
  success = '';

  constructor(
    private lifestyleService: LifestyleService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnChanges(): void {
    if (this.patientId != null) {
      this.load();
    }
  }

  private load(): void {
    this.lifestyleService.get(this.patientId!).subscribe({
      next: (l) => {
        this.smoking = l.smoking;
        this.physicalActivity = l.physicalActivity ?? '';
        this.alcoholConsumption = l.alcoholConsumption ?? '';
        this.diet = l.diet ?? '';
        this.sleepDuration = l.sleepDuration;
        this.configured = l.configured;
        this.loaded = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = 'Erreur ' + err.status + ' : impossible de charger votre mode de vie.';
        this.loaded = true;
        this.cdr.detectChanges();
      }
    });
  }

  save(): void {
    if (this.patientId == null) {
      return;
    }

    this.error = '';
    this.success = '';
    this.isSaving = true;

    this.lifestyleService.save(this.patientId, {
      smoking: this.smoking,
      physicalActivity: this.physicalActivity || null,
      alcoholConsumption: this.alcoholConsumption || null,
      diet: this.diet.trim() || null,
      sleepDuration: this.sleepDuration
    }).subscribe({
      next: (l) => {
        this.isSaving = false;
        this.configured = l.configured;
        this.success = 'Mode de vie enregistré ✅';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSaving = false;
        this.error = err.error?.message ?? ('Erreur ' + err.status + ' : enregistrement impossible');
        this.cdr.detectChanges();
      }
    });
  }
}