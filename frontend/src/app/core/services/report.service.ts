import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  ConfirmReportRequest,
  ExtractReportResponse,
  MedicalReport,
} from '../models/medremind.models';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);

  extract(patientId: number, file: File, consent: boolean) {
    const formData = new FormData();
    formData.append('consent', String(consent));
    formData.append('file', file);
    return this.http.post<ExtractReportResponse>(
      `${environment.apiUrl}/patients/${patientId}/reports/extract`,
      formData
    );
  }

  confirmAndSave(patientId: number, payload: ConfirmReportRequest) {
    return this.http.post<MedicalReport>(
      `${environment.apiUrl}/patients/${patientId}/reports`,
      payload
    );
  }

  list(patientId: number) {
    return this.http.get<MedicalReport[]>(`${environment.apiUrl}/patients/${patientId}/reports`);
  }
}
