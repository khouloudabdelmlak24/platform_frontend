import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Auth } from '../../core/services/auth';

interface AuditLog {
  id: number;
  action: string;
  resource: string | null;
  details: string | null;
  ipAddress: string | null;
  timestamp: string;
  userEmail: string | null;
  userName: string | null;
}

interface AuditLogPage {
  content: AuditLog[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

interface Stats {
  totalUsers: number;
  totalPatients: number;
  totalDoctors: number;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  private apiUrl = '/api/admin';

  stats: Stats | null = null;
  statsError = '';

  logs: AuditLog[] = [];
  logsError = '';
  logsLoading = false;

  // Filtres
  actions: string[] = [];
  filterAction = '';
  filterEmail = '';
  filterFrom = '';
  filterTo = '';
  showFilters = false;

  // Pagination
  page = 0;
  size = 20;
  totalPages = 0;
  totalElements = 0;

  constructor(
    private authService: Auth,
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.http.get<Stats>(`${this.apiUrl}/stats`).subscribe({
      next: (data) => {
        this.stats = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.statsError = 'Erreur ' + err.status + ' : ' + (err.error?.message ?? err.statusText ?? 'inconnue');
        this.cdr.detectChanges();
      }
    });

    this.http.get<string[]>(`${this.apiUrl}/audit-logs/actions`).subscribe({
      next: (data) => {
        this.actions = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.actions = [];
      }
    });

    this.loadLogs();
  }

  // ---------- Filtres ----------

  get activeFilterCount(): number {
    return [this.filterAction, this.filterEmail.trim(), this.filterFrom, this.filterTo]
      .filter(value => !!value).length;
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  @HostListener('document:click')
  closeFilters(): void {
    this.showFilters = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.showFilters = false;
  }

  setPreset(days: number): void {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - (days - 1));
    this.filterFrom = this.toIsoDate(from);
    this.filterTo = this.toIsoDate(to);
    this.applyFilters();
  }

  clearFilter(kind: 'action' | 'email' | 'dates'): void {
    if (kind === 'action') {
      this.filterAction = '';
    } else if (kind === 'email') {
      this.filterEmail = '';
    } else {
      this.filterFrom = '';
      this.filterTo = '';
    }
    this.applyFilters();
  }

  applyFilters(): void {
    this.page = 0;
    this.loadLogs();
  }

  resetFilters(): void {
    this.filterAction = '';
    this.filterEmail = '';
    this.filterFrom = '';
    this.filterTo = '';
    this.page = 0;
    this.loadLogs();
  }

  private toIsoDate(date: Date): string {
    // Format yyyy-MM-dd en heure locale
    return date.toLocaleDateString('sv-SE');
  }

  // ---------- Chargement ----------

  loadLogs(): void {
    this.logsLoading = true;
    this.logsError = '';

    let params = new HttpParams()
      .set('page', this.page)
      .set('size', this.size);

    if (this.filterAction) {
      params = params.set('action', this.filterAction);
    }
    if (this.filterEmail.trim()) {
      params = params.set('email', this.filterEmail.trim());
    }
    if (this.filterFrom) {
      params = params.set('from', this.filterFrom);
    }
    if (this.filterTo) {
      params = params.set('to', this.filterTo);
    }

    this.http.get<AuditLogPage>(`${this.apiUrl}/audit-logs`, { params }).subscribe({
      next: (data) => {
        this.logs = data.content;
        this.totalPages = data.totalPages;
        this.totalElements = data.totalElements;
        this.logsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.logsError = 'Erreur ' + err.status + ' : ' + (err.error?.message ?? err.statusText ?? 'inconnue');
        this.logsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  previousPage(): void {
    if (this.page > 0) {
      this.page--;
      this.loadLogs();
    }
  }

  nextPage(): void {
    if (this.page + 1 < this.totalPages) {
      this.page++;
      this.loadLogs();
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}