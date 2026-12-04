import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MeasurementStats } from '../models/stats.model';

@Injectable({ providedIn: 'root' })
export class MeasurementStatsService {

  private apiUrl = 'http://localhost:8082/api/patients';

  constructor(private http: HttpClient) {}

  // from et to : dates au format yyyy-MM-dd (optionnelles)
  getStats(patientId: number, from?: string, to?: string): Observable<MeasurementStats> {
    let params = new HttpParams();
    if (from) { params = params.set('from', from); }
    if (to) { params = params.set('to', to); }
    return this.http.get<MeasurementStats>(`${this.apiUrl}/${patientId}/measurements/stats`, { params });
  }
}