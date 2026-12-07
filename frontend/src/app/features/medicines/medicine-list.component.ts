import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Medicine } from '../../core/models/medremind.models';
import { MedicineService } from '../../core/services/medicine.service';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { RefillDialogComponent } from './refill-dialog.component';

@Component({
  selector: 'app-medicine-list',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatDialogModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="mr-page">
      <div class="header-row">
        <div>
          <h1>Medicines</h1>
          @if (selectedPatient()) {
            <p class="mr-muted">Schedule &amp; stock for {{ selectedPatient()!.name }}</p>
          }
        </div>
        @if (selectedPatient()) {
          <a mat-flat-button color="primary" class="mr-touch-btn" routerLink="/medicines/new">
            <mat-icon>add</mat-icon>
            Add medicine
          </a>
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
      } @else if (medicines().length === 0 && !loading()) {
        <app-empty-state
          icon="medication"
          title="No medicine yet. Add your first one."
          subtitle="Track daily dose times, stock levels, and refill alerts."
          actionLabel="Add first medicine"
          (action)="goNew()"
        />
      } @else {
        <div class="med-grid">
          @for (med of medicines(); track med.id) {
            <article class="mr-card med-card" [class.stopped]="!med.active">
              <div class="card-top">
                <div>
                  <h2>{{ med.name }} ({{ med.strength }})</h2>
                  <p class="mr-muted">
                    {{ med.tabletsPerDose }} tablet(s) · Times: {{ formatTimes(med.dailyTimes) }}
                  </p>
                </div>
                <span class="status-pill" [class.inactive]="!med.active">
                  {{ med.active ? 'Active' : 'Stopped' }}
                </span>
              </div>

              <p>
                <strong>Stock:</strong> {{ med.tabletsInStock }} tablet(s) ·
                <strong>{{ med.daysLeft }} day(s) left</strong>
              </p>

              @if (med.active && med.lowStockWarning) {
                <div class="mr-warning-banner" role="status">
                  <mat-icon aria-hidden="true" style="vertical-align: middle">warning</mat-icon>
                  {{
                    med.runsOutBeforeChannelling
                      ? 'Stock will run out before the next channelling visit.'
                      : '5 days or fewer remaining. Plan a refill soon.'
                  }}
                </div>
              }

              @if (med.instructions) {
                <p class="mr-muted">{{ med.instructions }}</p>
              }

              <div class="actions-row">
                <button mat-flat-button color="primary" class="mr-touch-btn" (click)="openRefill(med)">
                  <mat-icon>inventory_2</mat-icon>
                  Refill
                </button>
                <a mat-stroked-button class="mr-touch-btn" [routerLink]="['/medicines', med.id, 'edit']">
                  Edit
                </a>
                @if (med.active) {
                  <button mat-stroked-button color="warn" class="mr-touch-btn" (click)="confirmStop(med)">
                    Stop
                  </button>
                }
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
    .med-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
      gap: 1rem;
    }
    .med-card.stopped {
      opacity: 0.78;
    }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .card-top h2 {
      margin: 0;
      font-size: 1.2rem;
    }
    .status-pill {
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.85rem;
      background: var(--mr-taken-bg);
      color: var(--mr-taken-fg);
    }
    .status-pill.inactive {
      background: var(--mr-skipped-bg);
      color: var(--mr-skipped-fg);
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 0.85rem;
    }
  `,
})
export class MedicineListComponent {
  private readonly patientService = inject(PatientService);
  private readonly medicineService = inject(MedicineService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly selectedPatient = this.patientService.selectedPatient;
  readonly medicines = signal<Medicine[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  constructor() {
    effect(() => {
      const patient = this.selectedPatient();
      if (patient) {
        this.load(patient.id);
      } else {
        this.medicines.set([]);
      }
    });
  }

  formatTimes(times: string[]): string {
    return times.map((t) => t.slice(0, 5)).join(', ');
  }

  openRefill(med: Medicine): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    const ref = this.dialog.open(RefillDialogComponent, {
      data: { patientId: patient.id, medicine: med },
    });
    ref.afterClosed().subscribe((updated: Medicine | undefined) => {
      if (updated) {
        this.medicines.update((list) => list.map((m) => (m.id === updated.id ? updated : m)));
      }
    });
  }

  confirmStop(med: Medicine): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Stop ${med.name}?`,
        message: 'Future daily doses will no longer be created for this medicine.',
        confirmLabel: 'Stop medicine',
        danger: true,
      },
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.medicineService.stop(patient.id, med.id).subscribe({
        next: (updated) => {
          this.medicines.update((list) => list.map((m) => (m.id === updated.id ? updated : m)));
        },
        error: (err) => this.errorMessage.set(extractFriendlyError(err)),
      });
    });
  }

  goPatients(): void {
    this.router.navigate(['/patients']);
  }

  goNew(): void {
    this.router.navigate(['/medicines/new']);
  }

  private load(patientId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.medicineService.list(patientId).subscribe({
      next: (list) => {
        this.medicines.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }
}
