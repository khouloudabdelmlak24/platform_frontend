import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Recommendation } from '../models/recommendation.model';

@Injectable({ providedIn: 'root' })
export class RecommendationService {

  private apiUrl = 'http://localhost:8082/api/patients';

  constructor(private http: HttpClient) {}

  // Conseils déjà enregistrés
  get(patientId: number): Observable<Recommendation[]> {
    return this.http.get<Recommendation[]>(`${this.apiUrl}/${patientId}/recommendations`);
  }

  // Recalcule les conseils à partir des données actuelles
  refresh(patientId: number): Observable<Recommendation[]> {
    return this.http.post<Recommendation[]>(`${this.apiUrl}/${patientId}/recommendations`, {});
  }
}