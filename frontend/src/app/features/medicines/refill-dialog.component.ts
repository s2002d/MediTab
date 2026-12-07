import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Medicine } from '../../core/models/medremind.models';
import { MedicineService } from '../../core/services/medicine.service';
import { extractFriendlyError } from '../../core/utils/error.util';

@Component({
  selector: 'app-refill-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Refill {{ data.medicine.name }}</h2>
    <mat-dialog-content>
      <p>Current stock: {{ data.medicine.tabletsInStock }} tablet(s)</p>
      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }
      <form [formGroup]="form">
        <mat-form-field appearance="outline" style="width: 100%">
          <mat-label>Tablets to add</mat-label>
          <input matInput type="number" min="1" formControlName="addedTablets" />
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
        {{ saving() ? 'Saving...' : 'Add tablets' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class RefillDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly medicineService = inject(MedicineService);
  readonly dialogRef = inject(MatDialogRef<RefillDialogComponent>);
  readonly data = inject<{ patientId: number; medicine: Medicine }>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    addedTablets: [30, [Validators.required, Validators.min(1), Validators.max(10000)]],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errorMessage.set('');
    this.medicineService
      .refill(this.data.patientId, this.data.medicine.id, this.form.getRawValue().addedTablets)
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.dialogRef.close(updated);
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(extractFriendlyError(err));
        },
      });
  }
}
