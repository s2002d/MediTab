import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { DashboardData } from '../models/medremind.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  getDashboard(patientId: number) {
    return this.http.get<DashboardData>(`${environment.apiUrl}/patients/${patientId}/dashboard`);
  }
}
