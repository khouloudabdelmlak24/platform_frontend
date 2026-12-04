import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Lifestyle, LifestyleRequest } from '../models/lifestyle.model';

@Injectable({ providedIn: 'root' })
export class LifestyleService {

  private apiUrl = 'http://localhost:8082/api/patients';

  constructor(private http: HttpClient) {}

  get(patientId: number): Observable<Lifestyle> {
    return this.http.get<Lifestyle>(`${this.apiUrl}/${patientId}/lifestyle`);
  }

  save(patientId: number, request: LifestyleRequest): Observable<Lifestyle> {
    return this.http.put<Lifestyle>(`${this.apiUrl}/${patientId}/lifestyle`, request);
  }
}