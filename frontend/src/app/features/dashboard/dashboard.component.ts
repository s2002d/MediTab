import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DashboardData, Dose } from '../../core/models/medremind.models';
import { DashboardService } from '../../core/services/dashboard.service';
import { DoseService } from '../../core/services/dose.service';
import { NotificationService } from '../../core/services/notification.service';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { AdherenceChartComponent } from '../../shared/components/adherence-chart/adherence-chart.component';
import { DoseStatusBadgeComponent } from '../../shared/components/dose-status-badge/dose-status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    DoseStatusBadgeComponent,
    AdherenceChartComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="mr-page">
      @if (!selectedPatient()) {
        <app-empty-state
          icon="person_add"
          title="No patient selected"
          subtitle="Create your first patient profile to manage daily doses, stock, and appointments."
          actionLabel="Create patient profile"
          (action)="goToPatients()"
        />
      } @else {
        <header class="dash-header">
          <div>
            <h1>{{ selectedPatient()!.name }}'s Care Today</h1>
            <p class="mr-muted">
              Guardian: {{ selectedPatient()!.guardianName }}
              @if (selectedPatient()!.allergies) {
                · Allergies: {{ selectedPatient()!.allergies }}
              }
            </p>
          </div>
          <div class="header-actions">
            <a mat-stroked-button class="mr-touch-btn" routerLink="/notifications">
              <mat-icon>notifications</mat-icon>
              Alerts
              @if (unreadCount() > 0) {
                <span class="unread-pill" [attr.aria-label]="unreadCount() + ' unread alerts'">
                  {{ unreadCount() }}
                </span>
              }
            </a>
            <a mat-flat-button color="primary" class="mr-touch-btn" routerLink="/medicines/new">
              <mat-icon>add</mat-icon>
              Add medicine
            </a>
          </div>
        </header>

        @if (errorMessage()) {
          <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
        }

        @if (loading()) {
          <div class="mr-card">Loading dashboard...</div>
        } @else if (data()) {
          <section class="section-block" aria-labelledby="today-doses-heading">
            <div class="section-head">
              <h2 id="today-doses-heading">Today's Doses</h2>
              <button mat-stroked-button class="mr-touch-btn" (click)="refresh()">
                <mat-icon>refresh</mat-icon>
                Refresh
              </button>
            </div>

            @if (data()!.todayDoses.length === 0) {
              @if (data()!.medicines.length === 0) {
                <app-empty-state
                  icon="medication"
                  title="No medicine yet. Add your first one."
                  subtitle="Once you add a medicine schedule, today's doses will appear here."
                  actionLabel="Add medicine"
                  (action)="goToNewMedicine()"
                />
              } @else {
                <div class="mr-card">
                  <p class="mr-muted">No doses scheduled for the rest of today.</p>
                </div>
              }
            } @else {
              <div class="dose-list">
                @for (dose of data()!.todayDoses; track dose.id) {
                  <article class="mr-card dose-card">
                    <div class="dose-main">
                      <div>
                        <div class="dose-time">{{ formatTime(dose.scheduledAt) }}</div>
                        <h3>{{ dose.medicineName }} ({{ dose.strength }})</h3>
                        <p class="mr-muted">
                          {{ dose.tabletsPerDose }} tablet(s)
                          @if (dose.instructions) {
                            · {{ dose.instructions }}
                          }
                        </p>
                      </div>
                      <app-dose-status-badge
                        [status]="dose.status"
                        [timeliness]="dose.takenTimeliness"
                      />
                    </div>

                    <div class="dose-actions">
                      @if (dose.status === 'PENDING' || dose.status === 'DUE' || dose.status === 'MISSED') {
                        <button
                          mat-flat-button
                          color="primary"
                          class="mr-touch-btn"
                          [disabled]="!dose.canTakeNow || busyDoseId() === dose.id"
                          (click)="takeDose(dose)"
                        >
                          <mat-icon>check</mat-icon>
                          Take
                        </button>
                        <button
                          mat-stroked-button
                          class="mr-touch-btn"
                          [disabled]="busyDoseId() === dose.id"
                          (click)="skipDose(dose)"
                        >
                          <mat-icon>skip_next</mat-icon>
                          Skip
                        </button>
                        @if (!dose.canTakeNow) {
                          <span class="mr-muted early-note">
                            Available within 2 hours of scheduled time
                          </span>
                        }
                      } @else {
                        <button
                          mat-stroked-button
                          class="mr-touch-btn"
                          [disabled]="busyDoseId() === dose.id"
                          (click)="undoDose(dose)"
                        >
                          <mat-icon>undo</mat-icon>
                          Undo
                        </button>
                      }
                    </div>
                  </article>
                }
              </div>
            }
          </section>

          <div class="dash-grid">
            <section class="mr-card" aria-labelledby="adherence-heading">
              <h2 id="adherence-heading">7-Day Adherence</h2>
              <app-adherence-chart [days]="data()!.adherence7Days" />
            </section>

            <section class="mr-card" aria-labelledby="stock-heading">
              <div class="section-head">
                <h2 id="stock-heading">Remaining Stock</h2>
                <a mat-button routerLink="/medicines">Manage</a>
              </div>
              @if (data()!.medicines.length === 0) {
                <p class="mr-muted">No medicine yet. Add your first one.</p>
              } @else {
                <ul class="stock-list">
                  @for (med of data()!.medicines; track med.id) {
                    @if (med.active) {
                      <li class="stock-item">
                        <div>
                          <strong>{{ med.name }}</strong>
                          <span class="mr-muted"> ({{ med.strength }})</span>
                          <div class="mr-muted">{{ med.tabletsInStock }} tablets · {{ med.daysLeft }} day(s) left</div>
                        </div>
                        @if (med.lowStockWarning) {
                          <span class="low-stock-tag">
                            <mat-icon aria-hidden="true">warning</mat-icon>
                            {{ med.runsOutBeforeChannelling ? 'Before visit' : 'Low stock' }}
                          </span>
                        }
                      </li>
                    }
                  }
                </ul>
              }
            </section>

            <section class="mr-card" aria-labelledby="channelling-heading">
              <div class="section-head">
                <h2 id="channelling-heading">Next Channelling Visit</h2>
                <a mat-button routerLink="/channelling">View all</a>
              </div>
              @if (data()!.nextChannelling; as appt) {
                <p class="highlight-line">{{ appt.doctor }}</p>
                <p>{{ appt.hospital }}</p>
                <p class="mr-muted">{{ formatDateTime(appt.appointmentAt) }}</p>
                @if (appt.notes) {
                  <p>{{ appt.notes }}</p>
                }
              } @else {
                <p class="mr-muted">No upcoming channelling visit scheduled.</p>
              }
            </section>

            <section class="mr-card" aria-labelledby="report-heading">
              <div class="section-head">
                <h2 id="report-heading">Latest Report Summary</h2>
                <a mat-button routerLink="/reports">Reports</a>
              </div>
              @if (data()!.latestReport; as report) {
                <p class="mr-muted">
                  {{ report.reportDate ?? 'Date not specified' }}
                  @if (report.hospital) {
                    · {{ report.hospital }}
                  }
                </p>
                <p>{{ report.summary || 'Saved report with extracted test results.' }}</p>
              } @else {
                <p class="mr-muted">No medical reports saved yet.</p>
              }
            </section>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .dash-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .dash-header h1 {
      margin: 0;
      font-size: 1.6rem;
    }
    .dash-header p {
      margin: 0.25rem 0 0;
    }
    .header-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .unread-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 24px;
      padding: 0 0.45rem;
      border-radius: 999px;
      background: var(--mr-missed-bg);
      color: var(--mr-missed-fg);
      font-weight: 700;
      font-size: 0.85rem;
      margin-left: 0.4rem;
    }
    .section-block {
      margin-bottom: 1.25rem;
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .section-head h2,
    section h2 {
      margin: 0;
      font-size: 1.25rem;
    }
    .dose-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .dose-card {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .dose-main {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .dose-time {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--mr-primary);
    }
    .dose-main h3 {
      margin: 0.15rem 0;
      font-size: 1.15rem;
    }
    .dose-main p {
      margin: 0;
    }
    .dose-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.65rem;
    }
    .early-note {
      font-size: 0.9rem;
    }
    .dash-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1rem;
    }
    .stock-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .stock-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding-bottom: 0.65rem;
      border-bottom: 1px solid var(--mr-border);
    }
    .stock-item:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .low-stock-tag {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.25rem 0.6rem;
      border-radius: 999px;
      background: var(--mr-due-bg);
      color: var(--mr-due-fg);
      font-weight: 600;
      font-size: 0.85rem;
    }
    .low-stock-tag mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .highlight-line {
      font-weight: 700;
      font-size: 1.1rem;
      margin-bottom: 0.25rem;
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly patientService = inject(PatientService);
  private readonly dashboardService = inject(DashboardService);
  private readonly doseService = inject(DoseService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly selectedPatient = this.patientService.selectedPatient;
  readonly data = signal<DashboardData | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly busyDoseId = signal<number | null>(null);
  readonly unreadCount = computed(
    () => this.data()?.unreadNotificationCount ?? this.notificationService.unreadCount()
  );

  constructor() {
    effect(() => {
      const patient = this.selectedPatient();
      if (patient) {
        this.loadDashboard(patient.id);
      } else {
        this.data.set(null);
      }
    });
  }

  ngOnInit(): void {
    if (this.patientService.patients().length === 0) {
      this.patientService.loadPatients().subscribe({
        error: (err) => this.errorMessage.set(extractFriendlyError(err)),
      });
    }
  }

  refresh(): void {
    const patient = this.selectedPatient();
    if (patient) {
      this.loadDashboard(patient.id);
    }
  }

  takeDose(dose: Dose): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    this.busyDoseId.set(dose.id);
    this.errorMessage.set('');
    this.doseService.take(patient.id, dose.id).subscribe({
      next: () => {
        this.busyDoseId.set(null);
        this.loadDashboard(patient.id);
      },
      error: (err) => {
        this.busyDoseId.set(null);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  skipDose(dose: Dose): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    this.busyDoseId.set(dose.id);
    this.errorMessage.set('');
    this.doseService.skip(patient.id, dose.id).subscribe({
      next: () => {
        this.busyDoseId.set(null);
        this.loadDashboard(patient.id);
      },
      error: (err) => {
        this.busyDoseId.set(null);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  undoDose(dose: Dose): void {
    const patient = this.selectedPatient();
    if (!patient) return;
    this.busyDoseId.set(dose.id);
    this.errorMessage.set('');
    this.doseService.undo(patient.id, dose.id).subscribe({
      next: () => {
        this.busyDoseId.set(null);
        this.loadDashboard(patient.id);
      },
      error: (err) => {
        this.busyDoseId.set(null);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  formatTime(isoDateTime: string): string {
    return isoDateTime.slice(11, 16);
  }

  formatDateTime(isoDateTime: string): string {
    return isoDateTime.replace('T', ' at ').slice(0, 19);
  }

  goToPatients(): void {
    this.router.navigate(['/patients']);
  }

  goToNewMedicine(): void {
    this.router.navigate(['/medicines/new']);
  }

  private loadDashboard(patientId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.dashboardService.getDashboard(patientId).subscribe({
      next: (dash) => {
        this.data.set(dash);
        this.notificationService.setUnreadCount(dash.unreadNotificationCount);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }
}
