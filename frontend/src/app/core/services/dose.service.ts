import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Dose } from '../models/medremind.models';

@Injectable({ providedIn: 'root' })
export class DoseService {
  private readonly http = inject(HttpClient);

  listForDate(patientId: number, date?: string) {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.get<Dose[]>(`${environment.apiUrl}/patients/${patientId}/doses${query}`);
  }

  take(patientId: number, doseId: number) {
    return this.http.post<Dose>(`${environment.apiUrl}/patients/${patientId}/doses/${doseId}/take`, {});
  }

  skip(patientId: number, doseId: number) {
    return this.http.post<Dose>(`${environment.apiUrl}/patients/${patientId}/doses/${doseId}/skip`, {});
  }

  undo(patientId: number, doseId: number) {
    return this.http.post<Dose>(`${environment.apiUrl}/patients/${patientId}/doses/${doseId}/undo`, {});
  }
}
