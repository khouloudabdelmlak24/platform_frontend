import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PatientAlert } from '../models/alert.model';

@Injectable({ providedIn: 'root' })
export class AlertService {

  private apiUrl = 'http://localhost:8082/api';

  constructor(private http: HttpClient) {}

  // Médecin : toutes les alertes (acknowledged : true, false ou absent pour toutes)
  getAll(acknowledged?: boolean): Observable<PatientAlert[]> {
    let params = new HttpParams();
    if (acknowledged !== undefined) {
      params = params.set('acknowledged', String(acknowledged));
    }
    return this.http.get<PatientAlert[]>(`${this.apiUrl}/doctor/alerts`, { params });
  }

  // Médecin : nombre d'alertes non traitées
  count(): Observable<{ unacknowledged: number }> {
    return this.http.get<{ unacknowledged: number }>(`${this.apiUrl}/doctor/alerts/count`);
  }

  // Médecin : marquer une alerte comme traitée
  acknowledge(alertId: number): Observable<PatientAlert> {
    return this.http.patch<PatientAlert>(`${this.apiUrl}/doctor/alerts/${alertId}/acknowledge`, {});
  }

  // Patient ou médecin : alertes d'un patient
  getForPatient(patientId: number, acknowledged?: boolean): Observable<PatientAlert[]> {
    let params = new HttpParams();
    if (acknowledged !== undefined) {
      params = params.set('acknowledged', String(acknowledged));
    }
    return this.http.get<PatientAlert[]>(`${this.apiUrl}/patients/${patientId}/alerts`, { params });
  }
}