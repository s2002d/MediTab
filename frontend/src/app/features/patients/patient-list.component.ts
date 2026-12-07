import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Patient } from '../../core/models/medremind.models';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { PatientFormDialogComponent } from './patient-form-dialog.component';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="mr-page">
      <div class="header-row">
        <div>
          <h1>Patient Profiles</h1>
          <p class="mr-muted">Select a patient to view their dashboard or manage guardian details.</p>
        </div>
        <button mat-flat-button color="primary" class="mr-touch-btn" (click)="openForm(null)">
          <mat-icon>person_add</mat-icon>
          Add patient
        </button>
      </div>

      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }

      @if (patients().length === 0 && !loading()) {
        <app-empty-state
          icon="groups"
          title="No patient profile yet"
          subtitle="Create a patient profile with guardian contact details to start tracking medicines."
          actionLabel="Add first patient"
          (action)="openForm(null)"
        />
      } @else {
        <div class="cards-grid">
          @for (patient of patients(); track patient.id) {
            <article class="mr-card patient-card" [class.selected]="selectedId() === patient.id">
              <div class="card-top">
                <div>
                  <h2>{{ patient.name }}</h2>
                  <p class="mr-muted">
                    {{ patient.bloodGroup ? 'Blood group: ' + patient.bloodGroup : 'Blood group not set' }}
                    @if (patient.dateOfBirth) {
                      · DOB: {{ patient.dateOfBirth }}
                    }
                  </p>
                </div>
                @if (selectedId() === patient.id) {
                  <span class="active-chip">Active</span>
                }
              </div>

              @if (patient.conditions) {
                <p><strong>Conditions:</strong> {{ patient.conditions }}</p>
              }
              @if (patient.allergies) {
                <p><strong>Allergies:</strong> {{ patient.allergies }}</p>
              }
              <p>
                <strong>Guardian:</strong> {{ patient.guardianName }} ({{ patient.guardianEmail }})
                @if (patient.guardianPhone) {
                  · {{ patient.guardianPhone }}
                }
              </p>

              <div class="actions-row">
                <button mat-flat-button color="primary" class="mr-touch-btn" (click)="usePatient(patient)">
                  Open dashboard
                </button>
                <button mat-stroked-button class="mr-touch-btn" (click)="openForm(patient)">
                  Edit
                </button>
                <button mat-stroked-button color="warn" class="mr-touch-btn" (click)="confirmDelete(patient)">
                  Delete
                </button>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .header-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    h1 {
      margin: 0;
    }
    .header-row p {
      margin: 0.25rem 0 0;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1rem;
    }
    .patient-card.selected {
      border-color: var(--mr-primary);
      border-width: 2px;
    }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .card-top h2 {
      margin: 0;
      font-size: 1.25rem;
    }
    .active-chip {
      background: var(--mr-taken-bg);
      color: var(--mr-taken-fg);
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.85rem;
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 1rem;
    }
  `,
})
export class PatientListComponent implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly patients = this.patientService.patients;
  readonly selectedId = this.patientService.selectedPatientId;
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loading.set(true);
    this.patientService.loadPatients().subscribe({
      next: () => this.loading.set(false),
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  openForm(patient: Patient | null): void {
    const ref = this.dialog.open(PatientFormDialogComponent, {
      data: patient,
      maxWidth: '95vw',
    });
    ref.afterClosed().subscribe((saved: Patient | undefined) => {
      if (saved && !patient) {
        this.router.navigate(['/dashboard']);
      }
    });
  }

  usePatient(patient: Patient): void {
    this.patientService.selectPatient(patient.id);
    this.router.navigate(['/dashboard']);
  }

  confirmDelete(patient: Patient): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete patient profile?',
        message: `Remove ${patient.name} and all their medicines, doses, appointments, and reports?`,
        confirmLabel: 'Delete',
        danger: true,
      },
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.patientService.deletePatient(patient.id).subscribe({
        error: (err) => this.errorMessage.set(extractFriendlyError(err)),
      });
    });
  }
}
