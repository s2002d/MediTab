import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ChannellingAppointment, ChannellingRequest } from '../models/medremind.models';

@Injectable({ providedIn: 'root' })
export class ChannellingService {
  private readonly http = inject(HttpClient);

  list(patientId: number) {
    return this.http.get<ChannellingAppointment[]>(
      `${environment.apiUrl}/patients/${patientId}/channelling`
    );
  }

  create(patientId: number, payload: ChannellingRequest) {
    return this.http.post<ChannellingAppointment>(
      `${environment.apiUrl}/patients/${patientId}/channelling`,
      payload
    );
  }

  update(patientId: number, appointmentId: number, payload: ChannellingRequest) {
    return this.http.put<ChannellingAppointment>(
      `${environment.apiUrl}/patients/${patientId}/channelling/${appointmentId}`,
      payload
    );
  }

  delete(patientId: number, appointmentId: number) {
    return this.http.delete<void>(
      `${environment.apiUrl}/patients/${patientId}/channelling/${appointmentId}`
    );
  }
}
