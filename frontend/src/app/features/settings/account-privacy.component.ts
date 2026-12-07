import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PatientService } from '../../core/services/patient.service';
import { PrivacyService } from '../../core/services/privacy.service';
import { ThemeService } from '../../core/services/theme.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-account-privacy',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatSlideToggleModule],
  template: `
    <div class="mr-page">
      <h1>Account &amp; Privacy</h1>
      <p class="mr-muted">
        Manage display theme, browser push notifications, and export or permanently delete your data.
      </p>

      @if (statusMessage()) {
        <div class="mr-success-banner" role="status">{{ statusMessage() }}</div>
      }
      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }

      <div class="settings-grid">
        <section class="mr-card">
          <h2>Account</h2>
          @if (account(); as acc) {
            <p><strong>Name:</strong> {{ acc.fullName }}</p>
            <p><strong>Email:</strong> {{ acc.email }}</p>
            <p><strong>Role:</strong> {{ acc.accountType }}</p>
          }
          <div class="row-actions">
            <mat-slide-toggle
              [checked]="theme.isDark()"
              (change)="theme.setDark($event.checked)"
            >
              Dark theme
            </mat-slide-toggle>
          </div>
          <div class="row-actions">
            <button mat-stroked-button class="mr-touch-btn" (click)="enablePush()">
              <mat-icon>notifications_active</mat-icon>
              Enable browser push notifications
            </button>
          </div>
        </section>

        <section class="mr-card">
          <h2>Export Your Data</h2>
          <p class="mr-muted">
            Download a JSON file containing your account, patient profiles, medicines, doses, channelling visits, reports, and notifications.
          </p>
          <button
            mat-flat-button
            color="primary"
            class="mr-touch-btn"
            [disabled]="exporting()"
            (click)="exportData()"
          >
            <mat-icon>download</mat-icon>
            {{ exporting() ? 'Preparing export...' : 'Export all data (JSON)' }}
          </button>
        </section>

        <section class="mr-card danger-card">
          <h2>Delete Account &amp; Data</h2>
          <p class="mr-muted">
            Permanently remove your MedRemind account and all patient profiles, medicines, doses, appointments, and reports. This cannot be undone.
          </p>
          <button
            mat-flat-button
            color="warn"
            class="mr-touch-btn"
            [disabled]="deleting()"
            (click)="confirmDeleteAccount()"
          >
            <mat-icon>delete_forever</mat-icon>
            {{ deleting() ? 'Deleting...' : 'Delete all my data' }}
          </button>
        </section>
      </div>
    </div>
  `,
  styles: `
    h1 {
      margin: 0 0 0.25rem;
    }
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }
    h2 {
      margin: 0 0 0.75rem;
      font-size: 1.25rem;
    }
    .row-actions {
      margin-top: 0.9rem;
    }
    .danger-card {
      border-color: var(--mr-missed-fg);
    }
  `,
})
export class AccountPrivacyComponent {
  private readonly auth = inject(AuthService);
  private readonly patientService = inject(PatientService);
  private readonly privacyService = inject(PrivacyService);
  private readonly notificationService = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  readonly theme = inject(ThemeService);

  readonly account = this.auth.account;
  readonly exporting = signal(false);
  readonly deleting = signal(false);
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');

  async enablePush(): Promise<void> {
    this.errorMessage.set('');
    this.statusMessage.set('');
    try {
      const result = await this.notificationService.enableBrowserPush();
      this.statusMessage.set(result.message);
    } catch (err) {
      this.errorMessage.set(extractFriendlyError(err, 'Could not enable browser push.'));
    }
  }

  exportData(): void {
    this.exporting.set(true);
    this.errorMessage.set('');
    this.privacyService.exportAllData().subscribe({
      next: (blob) => {
        this.exporting.set(false);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'medremind-export.json';
        a.click();
        URL.revokeObjectURL(url);
        this.statusMessage.set('Your data export has been downloaded.');
      },
      error: (err) => {
        this.exporting.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  confirmDeleteAccount(): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete your account and all data?',
        message: 'Every patient profile, medicine, dose log, report, and alert will be permanently deleted.',
        confirmLabel: 'Delete everything',
        danger: true,
      },
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.deleting.set(true);
      this.privacyService.deleteAccount().subscribe({
        next: () => {
          this.deleting.set(false);
          this.patientService.clear();
          this.auth.clearSessionAndRedirect();
        },
        error: (err) => {
          this.deleting.set(false);
          this.errorMessage.set(extractFriendlyError(err));
        },
      });
    });
  }
}
