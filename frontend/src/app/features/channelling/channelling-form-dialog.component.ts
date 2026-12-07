import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ChannellingAppointment, ChannellingRequest } from '../../core/models/medremind.models';
import { ChannellingService } from '../../core/services/channelling.service';
import { extractFriendlyError } from '../../core/utils/error.util';

@Component({
  selector: 'app-channelling-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.existing ? 'Edit Channelling Visit' : 'Add Channelling Visit' }}</h2>
    <mat-dialog-content>
      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Doctor</mat-label>
          <input matInput formControlName="doctor" placeholder="e.g. Dr. Perera" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Hospital / Clinic</mat-label>
          <input matInput formControlName="hospital" placeholder="e.g. Asiri Central" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date and time</mat-label>
          <input matInput type="datetime-local" formControlName="appointmentAt" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Notes (optional)</mat-label>
          <textarea matInput rows="2" formControlName="notes"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button class="mr-touch-btn" (click)="dialogRef.close()">Cancel</button>
      <button
        mat-flat-button
        color="primary"
        class="mr-touch-btn"
        [disabled]="saving()"
        (click)="save()"
      >
        {{ saving() ? 'Saving...' : 'Save visit' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      padding-top: 0.5rem;
      min-width: min(440px, 82vw);
    }
  `,
})
export class ChannellingFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly channellingService = inject(ChannellingService);
  readonly dialogRef = inject(MatDialogRef<ChannellingFormDialogComponent>);
  readonly data = inject<{ patientId: number; existing?: ChannellingAppointment }>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    doctor: [this.data.existing?.doctor ?? '', [Validators.required]],
    hospital: [this.data.existing?.hospital ?? '', [Validators.required]],
    appointmentAt: [
      this.data.existing ? this.data.existing.appointmentAt.slice(0, 16) : '',
      [Validators.required],
    ],
    notes: [this.data.existing?.notes ?? ''],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const payload: ChannellingRequest = {
      doctor: raw.doctor.trim(),
      hospital: raw.hospital.trim(),
      appointmentAt: raw.appointmentAt.length === 16 ? `${raw.appointmentAt}:00` : raw.appointmentAt,
      notes: raw.notes || null,
    };

    this.saving.set(true);
    this.errorMessage.set('');
    const op$ = this.data.existing
      ? this.channellingService.update(this.data.patientId, this.data.existing.id, payload)
      : this.channellingService.create(this.data.patientId, payload);

    op$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.dialogRef.close(saved);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }
}
