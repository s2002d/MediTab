import { Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ChannellingAppointment } from '../../core/models/medremind.models';
import { ChannellingService } from '../../core/services/channelling.service';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ChannellingFormDialogComponent } from './channelling-form-dialog.component';

@Component({
  selector: 'app-channelling-list',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="mr-page">
      <div class="header-row">
        <div>
          <h1>Channelling Visits</h1>
          @if (selectedPatient()) {
            <p class="mr-muted">
              Appointments for {{ selectedPatient()!.name }}. Reminders are sent 1 day before.
            </p>
          }
        </div>
        @if (selectedPatient()) {
          <button mat-flat-button color="primary" class="mr-touch-btn" (click)="openForm()">
            <mat-icon>event</mat-icon>
            Add visit
          </button>
        }
      </div>

      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }

      @if (!selectedPatient()) {
        <app-empty-state
          icon="person_add"
          title="Select or create a patient first"
          actionLabel="Go to patients"
          (action)="goPatients()"
        />
      } @else if (appointments().length === 0 && !loading()) {
        <app-empty-state
          icon="event_available"
          title="No channelling visits yet"
          subtitle="Add your next doctor visit to get a reminder one day before and stock alerts."
          actionLabel="Add channelling visit"
          (action)="openForm()"
        />
      } @else {
        <div class="appt-list">
          @for (appt of appointments(); track appt.id) {
            <article class="mr-card appt-card">
              <div class="appt-head">
                <div>
                  <h2>{{ appt.doctor }}</h2>
                  <p class="mr-muted">{{ appt.hospital }} · {{ formatDateTime(appt.appointmentAt) }}</p>
                </div>
                @if (appt.reminded) {
                  <span class="reminded-chip">Reminder sent</span>
                }
              </div>
              @if (appt.notes) {
                <p>{{ appt.notes }}</p>
              }
              <div class="actions-row">
                <button mat-stroked-button class="mr-touch-btn" (click)="openForm(appt)">Edit</button>
                <button mat-stroked-button color="warn" class="mr-touch-btn" (click)="confirmDelete(appt)">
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
    .appt-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .appt-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .appt-head h2 {
      margin: 0;
      font-size: 1.2rem;
    }
    .reminded-chip {
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      background: var(--mr-taken-bg);
      color: var(--mr-taken-fg);
      font-weight: 600;
      font-size: 0.85rem;
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }
  `,
})
export class ChannellingListComponent {
  private readonly patientService = inject(PatientService);
  private readonly channellingService = inject(ChannellingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly selectedPatient = this.patientService.selectedPatient;
  readonly appointments = signal<ChannellingAppointment[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  constructor() {
    effect(() => {
      const patient = this.selectedPatient();
      if (patient) {
        this.load(patient.id);
      } else {
        this.appointments.set([]);
      }
    });
  }

  openForm(existing?: ChannellingAppointment): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    const ref = this.dialog.open(ChannellingFormDialogComponent, {
      data: { patientId: patient.id, existing },
      maxWidth: '95vw',
    });
    ref.afterClosed().subscribe((saved: ChannellingAppointment | undefined) => {
      if (saved) {
        this.load(patient.id);
      }
    });
  }

  confirmDelete(appt: ChannellingAppointment): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete appointment?',
        message: `Remove visit with ${appt.doctor} at ${appt.hospital}?`,
        confirmLabel: 'Delete',
        danger: true,
      },
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.channellingService.delete(patient.id, appt.id).subscribe({
        next: () => this.load(patient.id),
        error: (err) => this.errorMessage.set(extractFriendlyError(err)),
      });
    });
  }

  formatDateTime(iso: string): string {
    return iso.replace('T', ' at ').slice(0, 19);
  }

  goPatients(): void {
    this.router.navigate(['/patients']);
  }

  private load(patientId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.channellingService.list(patientId).subscribe({
      next: (list) => {
        this.appointments.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }
}
