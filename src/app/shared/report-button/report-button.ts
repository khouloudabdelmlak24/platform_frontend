import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-report-button',
  imports: [],
  template: `
    <button type="button" class="report-btn" (click)="download()" [disabled]="loading">
      {{ loading ? 'Génération...' : label }}
    </button>
    @if (error) {
      <span class="report-error">{{ error }}</span>
    }
  `,
  styles: [`
    .report-btn {
      background: #1976d2;
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      cursor: pointer;
      font-size: 14px;
      white-space: nowrap;
    }
    .report-btn:disabled { opacity: 0.6; cursor: wait; }
    .report-error { color: #c62828; margin-left: 8px; font-size: 13px; }
  `]
})
export class ReportButton {
  @Input({ required: true }) patientId!: number;
  @Input() label = 'Télécharger le rapport PDF';

  loading = false;
  error = '';

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  download(): void {
    this.loading = true;
    this.error = '';

    this.http
      .get(`http://localhost:8082/api/patients/${this.patientId}/report`, { responseType: 'blob' })
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `rapport-patient-${this.patientId}.pdf`;
          link.click();
          URL.revokeObjectURL(url);
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.error = 'Impossible de générer le rapport.';
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }
}