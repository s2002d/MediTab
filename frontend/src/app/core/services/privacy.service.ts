import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PrivacyService {
  private readonly http = inject(HttpClient);

  exportAllData() {
    return this.http.get(`${environment.apiUrl}/account/export`, {
      responseType: 'blob',
    });
  }

  deleteAccount() {
    return this.http.delete<void>(`${environment.apiUrl}/account`);
  }
}
