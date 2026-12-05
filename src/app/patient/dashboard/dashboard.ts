import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Auth } from '../../core/services/auth';
import { ReportButton } from '../../shared/report-button/report-button';
import { RiskAssessmentService } from '../../core/services/risk-assessment';
import { RiskAssessment } from '../../core/models/risk.model';
import { MeasurementStatsService } from '../../core/services/measurement-stats';
import { MeasurementStats } from '../../core/models/stats.model';
import { ChartSeries, LineChart } from '../../shared/line-chart/line-chart';
import { LifestyleForm } from '../../shared/lifestyle-form/lifestyle-form';
import { MyAdvice } from '../../shared/my-advice/my-advice';

interface Measurement {
  id: number;
  systolicPressure: number;
  diastolicPressure: number;
  bloodGlucose: number | null;
  cholesterol: number | null;
  weight: number | null;
  height: number | null;
  bmi: number | null;
  riskLevel: string | null;
  riskScore: number | null;
  riskFactors: string | null;
  measurementDate: string;
}

const FEATURE_LABELS: Record<string, string> = {
  age_years: 'votre âge',
  gender: 'votre genre',
  height: 'votre taille',
  weight: 'votre poids',
  bmi: 'votre IMC',
  ap_hi: 'votre tension systolique',
  ap_lo: 'votre tension diastolique',
  pulse_pressure: 'votre pression pulsée',
  cholesterol: 'votre cholestérol',
  gluc: 'votre glycémie',
  smoke: 'le tabac',
  alco: 'l\'alcool',
  active: 'votre activité physique'
};

const LEVEL_LABELS: Record<string, string> = {
  LOW: 'Risque faible',
  MODERATE: 'Risque modéré',
  HIGH: 'Risque élevé'
};

const LEVEL_MESSAGES: Record<string, string> = {
  LOW: 'Votre niveau de risque estimé est faible. Continuez à suivre régulièrement vos mesures.',
  MODERATE: 'Votre niveau de risque estimé est modéré. Parlez-en à votre médecin lors de votre prochain rendez-vous.',
  HIGH: 'Votre niveau de risque estimé est élevé. Nous vous conseillons d\'en parler rapidement à votre médecin.'
};

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, LineChart, LifestyleForm, MyAdvice,ReportButton],  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  private apiUrl = 'http://localhost:8082/api/patients';

  profile: any = null;
  profileError = '';

  measurements: Measurement[] = [];
  measurementsError = '';

  // --- Mon niveau de risque ---
  riskHistory: RiskAssessment[] = [];
  latestRisk: RiskAssessment | null = null;
  riskLoaded = false;
  riskError = '';

  // --- Mon évolution (graphiques et statistiques) ---
  period: 7 | 30 | 0 = 30;          // 0 = toutes les mesures
  stats: MeasurementStats | null = null;
  statsError = '';
  chartLabels: string[] = [];
  bpSeries: ChartSeries[] = [];
  weightSeries: ChartSeries[] = [];
  bmiSeries: ChartSeries[] = [];

  // Champs du formulaire d'ajout
  systolicPressure: number | null = null;
  diastolicPressure: number | null = null;
  bloodGlucose: number | null = null;
  cholesterol: number | null = null;
  weight: number | null = null;
  height: number | null = null;

  formError = '';
  formSuccess = '';
  isSaving = false;

  constructor(
    private authService: Auth,
    private router: Router,
    private http: HttpClient,
    private riskService: RiskAssessmentService,
    private statsService: MeasurementStatsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    // 1) On charge le profil (qui contient l'id du patient), 2) puis ses mesures et son risque
    this.http.get<any>(`${this.apiUrl}/me`).subscribe({
      next: (data) => {
        this.profile = data;
        this.cdr.detectChanges();
        this.loadMeasurements();
        this.loadRisk();
      },
      error: (err) => {
        this.profileError = 'Erreur ' + err.status + ' : ' + (err.error?.message ?? err.statusText ?? 'inconnue');
        this.cdr.detectChanges();
      }
    });
  }

  loadMeasurements(): void {
    this.http.get<Measurement[]>(`${this.apiUrl}/${this.profile.id}/measurements`).subscribe({
      next: (data) => {
        // Les mesures les plus récentes en premier
        this.measurements = [...data].sort((a, b) =>
          new Date(b.measurementDate).getTime() - new Date(a.measurementDate).getTime()
        );
        this.measurementsError = '';
        this.cdr.detectChanges();
        this.refreshEvolution();
      },
      error: (err) => {
        this.measurementsError = 'Erreur ' + err.status + ' : ' + (err.error?.message ?? err.statusText ?? 'inconnue');
        this.cdr.detectChanges();
      }
    });
  }

  // Charge les évaluations de risque du patient connecté
  loadRisk(): void {
    this.riskService.getHistory(this.profile.id).subscribe({
      next: (list) => {
        // On ignore les anciennes lignes vides, la plus récente en premier
        this.riskHistory = list
          .filter(a => a.riskScore !== null)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        this.latestRisk = this.riskHistory[0] ?? null;
        this.riskError = '';
        this.riskLoaded = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.riskError = 'Erreur ' + err.status + ' : impossible de charger votre évaluation.';
        this.riskLoaded = true;
        this.cdr.detectChanges();
      }
    });
  }

  // --- Évolution : graphiques et statistiques ---
  setPeriod(days: 7 | 30 | 0): void {
    this.period = days;
    this.refreshEvolution();
  }

  refreshEvolution(): void {
    const cutoff = this.period > 0 ? Date.now() - this.period * 86400000 : 0;

    // Ordre chronologique (de la plus ancienne à la plus récente) pour les courbes
    const list = this.measurements
      .filter(m => new Date(m.measurementDate).getTime() >= cutoff)
      .reverse();

    this.chartLabels = list.map(m => this.shortDate(m.measurementDate));
    this.bpSeries = [
      { name: 'Systolique', color: '#c62828', values: list.map(m => m.systolicPressure) },
      { name: 'Diastolique', color: '#1565c0', values: list.map(m => m.diastolicPressure) }
    ];
    this.weightSeries = [
      { name: 'Poids', color: '#2e7d32', values: list.map(m => m.weight) }
    ];
    this.bmiSeries = [
      { name: 'IMC', color: '#6a1b9a', values: list.map(m => m.bmi) }
    ];
    this.cdr.detectChanges();

    this.loadStats();
  }

  loadStats(): void {
    if (!this.profile) {
      return;
    }
    const from = this.period > 0
      ? this.dateParam(new Date(Date.now() - this.period * 86400000))
      : undefined;

    this.statsService.getStats(this.profile.id, from).subscribe({
      next: (s) => {
        this.stats = s;
        this.statsError = '';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.statsError = 'Erreur ' + err.status + ' : impossible de charger les statistiques.';
        this.cdr.detectChanges();
      }
    });
  }

  private shortDate(iso: string): string {
    const d = new Date(iso);
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }

  private dateParam(d: Date): string {
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  trendArrow(trend: string | null | undefined): string {
    switch (trend) {
      case 'UP': return '↑';
      case 'DOWN': return '↓';
      case 'STABLE': return '→';
      default: return '—';
    }
  }

  trendLabel(trend: string | null | undefined): string {
    switch (trend) {
      case 'UP': return 'En hausse';
      case 'DOWN': return 'En baisse';
      case 'STABLE': return 'Stable';
      default: return 'Pas assez de données';
    }
  }

  addMeasurement(): void {
    this.formError = '';
    this.formSuccess = '';

    if (this.systolicPressure == null || this.diastolicPressure == null) {
      this.formError = 'La pression systolique et la pression diastolique sont obligatoires';
      return;
    }
    if (!this.profile) {
      return;
    }

    this.isSaving = true;

    this.http.post(`${this.apiUrl}/${this.profile.id}/measurements`, {
      systolicPressure: this.systolicPressure,
      diastolicPressure: this.diastolicPressure,
      bloodGlucose: this.bloodGlucose,
      cholesterol: this.cholesterol,
      weight: this.weight,
      height: this.height
    }).subscribe({
      next: () => {
        this.isSaving = false;
        this.formSuccess = 'Mesure enregistrée ✅';
        this.systolicPressure = null;
        this.diastolicPressure = null;
        this.bloodGlucose = null;
        this.cholesterol = null;
        this.weight = null;
        this.height = null;
        this.cdr.detectChanges();
        this.loadMeasurements();
      },
      error: (err) => {
        this.isSaving = false;
        this.formError = 'Erreur ' + err.status + ' : ' + (err.error?.message ?? err.statusText ?? 'inconnue');
        this.cdr.detectChanges();
      }
    });
  }

  // --- Aides d'affichage du risque ---
  percent(score: number | null): number {
    return Math.round((score ?? 0) * 100);
  }

  levelText(level: string | null): string {
    return LEVEL_LABELS[level ?? ''] ?? 'Niveau inconnu';
  }

  levelMessage(level: string | null): string {
    return LEVEL_MESSAGES[level ?? ''] ?? '';
  }

  // Facteurs qui augmentent le risque, en langage simple
  get increasingFactors(): string[] {
    return (this.latestRisk?.topFactors ?? [])
      .filter(f => f.direction === 'increase')
      .map(f => FEATURE_LABELS[f.feature] ?? f.feature);
  }

  // Facteurs qui diminuent le risque, en langage simple
  get decreasingFactors(): string[] {
    return (this.latestRisk?.topFactors ?? [])
      .filter(f => f.direction !== 'increase')
      .map(f => FEATURE_LABELS[f.feature] ?? f.feature);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}