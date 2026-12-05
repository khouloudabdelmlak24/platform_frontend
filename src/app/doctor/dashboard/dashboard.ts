import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReportButton } from '../../shared/report-button/report-button';
import { HttpClient } from '@angular/common/http';
import { Auth } from '../../core/services/auth';
import { AlertCenter } from '../../shared/alert-center/alert-center';
import { RiskAssessmentService } from '../../core/services/risk-assessment';
import { PatientRiskSummary, RiskAssessment, RiskFactor } from '../../core/models/risk.model';

interface PatientItem {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string | null;
  gender: string | null;
}

const FEATURE_LABELS: Record<string, string> = {
  age_years: 'Âge',
  gender: 'Genre',
  height: 'Taille',
  weight: 'Poids',
  bmi: 'IMC',
  ap_hi: 'Tension systolique',
  ap_lo: 'Tension diastolique',
  pulse_pressure: 'Pression pulsée',
  cholesterol: 'Cholestérol',
  gluc: 'Glycémie',
  smoke: 'Tabac',
  alco: 'Alcool',
  active: 'Activité physique'
};

const LEVEL_LABELS: Record<string, string> = {
  LOW: 'Risque faible',
  MODERATE: 'Risque modéré',
  HIGH: 'Risque élevé'
};

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, AlertCenter, ReportButton],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {

  patients: PatientItem[] = [];
  patientNames: Record<number, string> = {};
  isLoading = true;
  errorMessage = '';

  // --- Prédiction ---
  selectedPatient: PatientItem | null = null;
  result: RiskAssessment | null = null;
  predictingId: number | null = null;
  predictError = '';

  // Dernière évaluation de chaque patient, indexée par id de patient
  latestRisks: Record<number, PatientRiskSummary> = {};

  // --- Historique ---
  historyPatient: PatientItem | null = null;
  history: RiskAssessment[] = [];
  historyLoading = false;
  historyError = '';

  constructor(
    private authService: Auth,
    private router: Router,
    private http: HttpClient,
    private riskService: RiskAssessmentService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadLatestRisks();

    this.http.get<PatientItem[]>('http://localhost:8082/api/patients').subscribe({
      next: (data) => {
        this.patients = data;
        this.patientNames = Object.fromEntries(
          data.map(p => [p.id, p.firstName + ' ' + p.lastName])
        );
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = 'Erreur ' + err.status + ' : ' + (err.error?.message ?? err.statusText ?? 'inconnue');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Statistique : nombre de patients dont le profil est renseigné
  get completedProfiles(): number {
    return this.patients.filter(p => !!p.dateOfBirth).length;
  }

  get highRiskCount(): number {
    return Object.values(this.latestRisks).filter(r => r.riskLevel === 'HIGH').length;
  }

  // Calcule l'âge à partir de la date de naissance (null si non renseignée)
  getAge(dateOfBirth: string | null): number | null {
    if (!dateOfBirth) return null;
    const birth = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  // Charge la dernière évaluation de chaque patient
  loadLatestRisks(): void {
    this.riskService.getLatestForAll().subscribe({
      next: (list) => {
        const map: Record<number, PatientRiskSummary> = {};
        for (const r of list) {
          map[r.patientId] = r;
        }
        this.latestRisks = map;
        this.cdr.detectChanges();
      },
      error: () => {
        // Non bloquant : le tableau reste affiché sans la colonne de risque
      }
    });
  }

  // Lance la prédiction pour un patient
  predict(patient: PatientItem): void {
    this.selectedPatient = patient;
    this.result = null;
    this.predictError = '';
    this.predictingId = patient.id;

    this.riskService.predict(patient.id).subscribe({
      next: (r) => {
        this.result = r;
        this.loadLatestRisks();
        this.predictingId = null;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.predictError = err.error?.message
          ?? ('Erreur ' + err.status + ' : impossible de calculer le risque pour le moment.');
        this.predictingId = null;
        this.cdr.detectChanges();
      }
    });
  }

  closeResult(): void {
    this.selectedPatient = null;
    this.result = null;
    this.predictError = '';
  }

  // Charge l'historique des évaluations d'un patient
  openHistory(patient: PatientItem): void {
    this.historyPatient = patient;
    this.history = [];
    this.historyError = '';
    this.historyLoading = true;

    this.riskService.getHistory(patient.id).subscribe({
      next: (list) => {
        this.history = list
          .filter(a => a.riskScore !== null)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        this.historyLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.historyError = 'Erreur ' + err.status + ' : impossible de charger l\'historique.';
        this.historyLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeHistory(): void {
    this.historyPatient = null;
    this.history = [];
    this.historyError = '';
  }

  // --- Aides d'affichage ---
  get riskPercent(): number {
    return Math.round((this.result?.riskScore ?? 0) * 100);
  }

  get levelLabel(): string {
    return LEVEL_LABELS[this.result?.riskLevel ?? ''] ?? 'Niveau inconnu';
  }

  percent(score: number | null): number {
    return Math.round((score ?? 0) * 100);
  }

  levelText(level: string | null): string {
    return LEVEL_LABELS[level ?? ''] ?? 'Niveau inconnu';
  }

  featureLabel(feature: string): string {
    return FEATURE_LABELS[feature] ?? feature;
  }

  // Largeur de la barre (en %) proportionnelle à l'impact le plus fort
  barWidth(factor: RiskFactor): number {
    const factors = this.result?.topFactors ?? [];
    const max = Math.max(...factors.map(f => Math.abs(f.impact)), 0.0001);
    return Math.round((Math.abs(factor.impact) / max) * 100);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}