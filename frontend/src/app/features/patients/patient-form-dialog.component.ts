import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Patient, PatientRequest } from '../../core/models/medremind.models';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';

@Component({
  selector: 'app-patient-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ existing ? 'Edit patient profile' : 'Add patient profile' }}</h2>
    <mat-dialog-content>
      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Patient full name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Date of birth</mat-label>
            <input matInput type="date" formControlName="dateOfBirth" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Blood group (e.g. O+)</mat-label>
            <input matInput formControlName="bloodGroup" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Allergies (optional)</mat-label>
          <textarea matInput rows="2" formControlName="allergies"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Medical conditions (optional)</mat-label>
          <textarea matInput rows="2" formControlName="conditions"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Patient phone for SMS alerts (optional, e.g. +9477...)</mat-label>
          <input matInput formControlName="patientPhone" />
        </mat-form-field>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Guardian name</mat-label>
            <input matInput formControlName="guardianName" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Guardian email</mat-label>
            <input matInput type="email" formControlName="guardianEmail" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Guardian phone for SMS alerts (optional, e.g. +9477...)</mat-label>
          <input matInput formControlName="guardianPhone" />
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
        {{ saving() ? 'Saving...' : 'Save profile' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      padding-top: 0.5rem;
      min-width: min(480px, 82vw);
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 0.65rem;
    }
  `,
})
export class PatientFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly patientService = inject(PatientService);
  readonly dialogRef = inject(MatDialogRef<PatientFormDialogComponent>);
  readonly existing = inject<Patient | null>(MAT_DIALOG_DATA, { optional: true });

  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    name: [this.existing?.name ?? '', [Validators.required]],
    dateOfBirth: [this.existing?.dateOfBirth ?? ''],
    bloodGroup: [this.existing?.bloodGroup ?? ''],
    allergies: [this.existing?.allergies ?? ''],
    conditions: [this.existing?.conditions ?? ''],
    patientPhone: [this.existing?.patientPhone ?? ''],
    guardianName: [this.existing?.guardianName ?? '', [Validators.required]],
    guardianEmail: [this.existing?.guardianEmail ?? '', [Validators.required, Validators.email]],
    guardianPhone: [this.existing?.guardianPhone ?? ''],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const payload: PatientRequest = {
      name: raw.name.trim(),
      dateOfBirth: raw.dateOfBirth || null,
      bloodGroup: raw.bloodGroup || null,
      allergies: raw.allergies || null,
      conditions: raw.conditions || null,
      patientPhone: raw.patientPhone || null,
      guardianName: raw.guardianName.trim(),
      guardianEmail: raw.guardianEmail.trim(),
      guardianPhone: raw.guardianPhone || null,
    };

    this.saving.set(true);
    this.errorMessage.set('');
    const op$ = this.existing
      ? this.patientService.updatePatient(this.existing.id, payload)
      : this.patientService.createPatient(payload);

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
