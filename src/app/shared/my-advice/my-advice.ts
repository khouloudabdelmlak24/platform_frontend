import { ChangeDetectorRef, Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RecommendationService } from '../../core/services/recommendation';
import { AlertService } from '../../core/services/alert';
import { Recommendation } from '../../core/models/recommendation.model';
import { PatientAlert } from '../../core/models/alert.model';

@Component({
  selector: 'app-my-advice',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-advice.html',
  styleUrl: './my-advice.css'
})
export class MyAdvice implements OnChanges {

  @Input() patientId: number | null = null;

  recommendations: Recommendation[] = [];
  alerts: PatientAlert[] = [];

  loaded = false;
  refreshing = false;
  error = '';
  alertsError = '';

  constructor(
    private recommendationService: RecommendationService,
    private alertService: AlertService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnChanges(): void {
    if (this.patientId != null) {
      this.loadRecommendations();
      this.loadAlerts();
    }
  }

  private loadRecommendations(): void {
    this.recommendationService.get(this.patientId!).subscribe({
      next: (list) => {
        if (list.length === 0) {
          // Première visite : on génère les conseils automatiquement
          this.refresh();
          return;
        }
        this.recommendations = list;
        this.loaded = true;
        this.error = '';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = 'Erreur ' + err.status + ' : impossible de charger vos conseils.';
        this.loaded = true;
        this.cdr.detectChanges();
      }
    });
  }

  refresh(): void {
    if (this.patientId == null) {
      return;
    }
    this.refreshing = true;
    this.recommendationService.refresh(this.patientId).subscribe({
      next: (list) => {
        this.recommendations = list;
        this.refreshing = false;
        this.loaded = true;
        this.error = '';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.refreshing = false;
        this.loaded = true;
        this.error = err.error?.message ?? ('Erreur ' + err.status + ' : mise à jour impossible.');
        this.cdr.detectChanges();
      }
    });
  }

  private loadAlerts(): void {
    this.alertService.getForPatient(this.patientId!).subscribe({
      next: (list) => {
        // Les 5 plus récentes
        this.alerts = [...list]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 5);
        this.alertsError = '';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.alertsError = 'Erreur ' + err.status + ' : impossible de charger vos alertes.';
        this.cdr.detectChanges();
      }
    });
  }

  severityLabel(severity: string): string {
    switch (severity) {
      case 'CRITICAL': return 'Important';
      case 'WARNING': return 'À surveiller';
      default: return 'Information';
    }
  }
}