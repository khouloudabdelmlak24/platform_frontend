import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertService } from '../../core/services/alert';
import { PatientAlert } from '../../core/models/alert.model';

type AlertFilter = 'pending' | 'done' | 'all';

const SEVERITY_WEIGHT: Record<string, number> = { CRITICAL: 3, WARNING: 2, INFO: 1 };

@Component({
  selector: 'app-alert-center',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './alert-center.html',
  styleUrl: './alert-center.css'
})
export class AlertCenter implements OnInit {

  // Optionnel : { 1: 'Sami Ben Ali' } pour afficher les noms à la place des numéros
  @Input() patientNames: Record<number, string> = {};

  filter: AlertFilter = 'pending';
  alerts: PatientAlert[] = [];
  pendingCount = 0;
  loading = false;
  error = '';

  constructor(
    private alertService: AlertService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.reload();
  }

  setFilter(filter: AlertFilter): void {
    this.filter = filter;
    this.loadList();
  }

  reload(): void {
    this.loadList();
    this.loadCount();
  }

  private loadList(): void {
    this.loading = true;
    const acknowledged =
      this.filter === 'pending' ? false :
      this.filter === 'done' ? true :
      undefined;

    this.alertService.getAll(acknowledged).subscribe({
      next: (list) => {
        // Les plus graves d'abord, puis les plus récentes
        this.alerts = [...list].sort((a, b) =>
          (SEVERITY_WEIGHT[b.severity] ?? 0) - (SEVERITY_WEIGHT[a.severity] ?? 0) ||
          b.createdAt.localeCompare(a.createdAt)
        );
        this.error = '';
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = 'Erreur ' + err.status + ' : impossible de charger les alertes.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadCount(): void {
    this.alertService.count().subscribe({
      next: (c) => {
        this.pendingCount = c.unacknowledged;
        this.cdr.detectChanges();
      },
      error: () => { /* le compteur est facultatif */ }
    });
  }

  acknowledge(alert: PatientAlert): void {
    this.alertService.acknowledge(alert.id).subscribe({
      next: () => this.reload(),
      error: (err) => {
        this.error = err.error?.message ?? ('Erreur ' + err.status + ' : action impossible.');
        this.cdr.detectChanges();
      }
    });
  }

  patientLabel(patientId: number): string {
    return this.patientNames[patientId] ?? ('Patient n°' + patientId);
  }

  severityLabel(severity: string): string {
    switch (severity) {
      case 'CRITICAL': return 'Critique';
      case 'WARNING': return 'Avertissement';
      default: return 'Info';
    }
  }
}