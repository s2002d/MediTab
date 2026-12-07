import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from './core/auth/auth.service';
import { NotificationService } from './core/services/notification.service';
import { PatientService } from './core/services/patient.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatToolbarModule,
  ],
  template: `
    <div class="app-shell">
      <mat-toolbar class="top-bar">
        <a routerLink="/dashboard" class="brand">
          <mat-icon aria-hidden="true">medication</mat-icon>
          <span>MedRemind</span>
        </a>

        <div class="top-right">
          @if (auth.isAuthenticated() && patients().length > 0) {
            <label class="sr-only" for="patient-select">Selected patient</label>
            <select
              id="patient-select"
              class="patient-select"
              [value]="selectedPatient()?.id ?? ''"
              (change)="onPatientChange($event)"
              aria-label="Active patient"
            >
              @for (p of patients(); track p.id) {
                <option [value]="p.id">{{ p.name }}</option>
              }
            </select>
          }

          <button
            mat-icon-button
            class="mr-touch-btn"
            (click)="theme.toggle()"
            [attr.aria-label]="theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'"
          >
            <mat-icon>{{ theme.isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
          </button>

          @if (auth.isAuthenticated()) {
            <button mat-stroked-button class="mr-touch-btn" (click)="auth.logout()">
              Sign out
            </button>
          }
        </div>
      </mat-toolbar>

      @if (auth.isAuthenticated()) {
        <nav class="main-nav" aria-label="Primary navigation">
          <a routerLink="/dashboard" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">today</mat-icon>
            <span>Today</span>
          </a>
          <a routerLink="/medicines" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">medication</mat-icon>
            <span>Medicines</span>
          </a>
          <a routerLink="/channelling" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">event</mat-icon>
            <span>Visits</span>
          </a>
          <a routerLink="/reports" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">description</mat-icon>
            <span>Reports</span>
          </a>
          <a routerLink="/patients" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">groups</mat-icon>
            <span>Patients</span>
          </a>
          <a routerLink="/notifications" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">notifications</mat-icon>
            <span>Alerts ({{ unreadCount() }})</span>
          </a>
          <a routerLink="/settings" routerLinkActive="active-link">
            <mat-icon aria-hidden="true">settings</mat-icon>
            <span>Privacy</span>
          </a>
        </nav>
      }

      <main class="main-content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .top-bar {
      background: var(--mr-surface);
      color: var(--mr-text);
      border-bottom: 1px solid var(--mr-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      min-height: 64px;
      padding: 0.5rem 1rem;
      flex-wrap: wrap;
      height: auto;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      text-decoration: none;
      color: var(--mr-primary);
      font-weight: 700;
      font-size: 1.25rem;
    }
    .top-right {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .patient-select {
      min-height: 44px;
      padding: 0.4rem 0.75rem;
      border-radius: 10px;
      border: 1px solid var(--mr-border);
      background: var(--mr-surface-alt);
      color: var(--mr-text);
      font-size: 0.95rem;
      font-weight: 600;
    }
    .main-nav {
      background: var(--mr-surface);
      border-bottom: 1px solid var(--mr-border);
      display: flex;
      gap: 0.25rem;
      overflow-x: auto;
      padding: 0.4rem 0.75rem;
    }
    .main-nav a {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-height: 44px;
      padding: 0.4rem 0.85rem;
      border-radius: 10px;
      text-decoration: none;
      color: var(--mr-text);
      font-weight: 500;
      white-space: nowrap;
    }
    .main-nav a.active-link {
      background: var(--mr-pending-bg);
      color: var(--mr-pending-fg);
      font-weight: 700;
    }
    .main-content {
      flex: 1;
      padding-bottom: 2rem;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
    }
  `,
})
export class App implements OnInit {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly patientService = inject(PatientService);
  private readonly notificationService = inject(NotificationService);

  readonly patients = this.patientService.patients;
  readonly selectedPatient = this.patientService.selectedPatient;
  readonly unreadCount = this.notificationService.unreadCount;

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.patientService.loadPatients().subscribe({ error: () => {} });
      this.notificationService.loadFeed().subscribe({ error: () => {} });
    }
  }

  onPatientChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const id = Number(value);
    if (Number.isFinite(id) && id > 0) {
      this.patientService.selectPatient(id);
    }
  }
}
