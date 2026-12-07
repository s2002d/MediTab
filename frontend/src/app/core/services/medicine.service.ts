import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Medicine, MedicineRequest } from '../models/medremind.models';

@Injectable({ providedIn: 'root' })
export class MedicineService {
  private readonly http = inject(HttpClient);

  list(patientId: number) {
    return this.http.get<Medicine[]>(`${environment.apiUrl}/patients/${patientId}/medicines`);
  }

  create(patientId: number, payload: MedicineRequest) {
    return this.http.post<Medicine>(`${environment.apiUrl}/patients/${patientId}/medicines`, payload);
  }

  update(patientId: number, medicineId: number, payload: MedicineRequest) {
    return this.http.put<Medicine>(
      `${environment.apiUrl}/patients/${patientId}/medicines/${medicineId}`,
      payload
    );
  }

  stop(patientId: number, medicineId: number) {
    return this.http.post<Medicine>(
      `${environment.apiUrl}/patients/${patientId}/medicines/${medicineId}/stop`,
      {}
    );
  }

  refill(patientId: number, medicineId: number, addedTablets: number) {
    return this.http.post<Medicine>(
      `${environment.apiUrl}/patients/${patientId}/medicines/${medicineId}/refill`,
      { addedTablets }
    );
  }
}
