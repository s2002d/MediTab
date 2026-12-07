import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Patient, PatientRequest } from '../models/medremind.models';

const SELECTED_PATIENT_KEY = 'medremind_selected_patient_id';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);

  private readonly patientsSignal = signal<Patient[]>([]);
  private readonly selectedIdSignal = signal<number | null>(this.readStoredId());

  readonly patients = this.patientsSignal.asReadonly();
  readonly selectedPatientId = this.selectedIdSignal.asReadonly();
  readonly selectedPatient = computed(() => {
    const list = this.patientsSignal();
    const id = this.selectedIdSignal();
    if (list.length === 0) return null;
    return list.find((p) => p.id === id) ?? list[0];
  });

  loadPatients() {
    return this.http.get<Patient[]>(`${environment.apiUrl}/patients`).pipe(
      tap((list) => {
        this.patientsSignal.set(list);
        const currentId = this.selectedIdSignal();
        if (list.length > 0 && !list.some((p) => p.id === currentId)) {
          this.selectPatient(list[0].id);
        } else if (list.length === 0) {
          this.selectPatient(null);
        }
      })
    );
  }

  selectPatient(id: number | null): void {
    this.selectedIdSignal.set(id);
    if (id === null) {
      localStorage.removeItem(SELECTED_PATIENT_KEY);
    } else {
      localStorage.setItem(SELECTED_PATIENT_KEY, String(id));
    }
  }

  createPatient(payload: PatientRequest) {
    return this.http.post<Patient>(`${environment.apiUrl}/patients`, payload).pipe(
      tap((created) => {
        this.patientsSignal.update((list) => [...list, created]);
        this.selectPatient(created.id);
      })
    );
  }

  updatePatient(patientId: number, payload: PatientRequest) {
    return this.http.put<Patient>(`${environment.apiUrl}/patients/${patientId}`, payload).pipe(
      tap((updated) => {
        this.patientsSignal.update((list) => list.map((p) => (p.id === patientId ? updated : p)));
      })
    );
  }

  deletePatient(patientId: number) {
    return this.http.delete<void>(`${environment.apiUrl}/patients/${patientId}`).pipe(
      tap(() => {
        this.patientsSignal.update((list) => list.filter((p) => p.id !== patientId));
        const remaining = this.patientsSignal();
        if (this.selectedIdSignal() === patientId) {
          this.selectPatient(remaining.length > 0 ? remaining[0].id : null);
        }
      })
    );
  }

  clear(): void {
    this.patientsSignal.set([]);
    this.selectPatient(null);
  }

  private readStoredId(): number | null {
    const raw = localStorage.getItem(SELECTED_PATIENT_KEY);
    if (!raw) return null;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }
}
