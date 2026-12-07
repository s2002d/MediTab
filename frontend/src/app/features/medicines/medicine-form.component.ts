import { Component, OnInit, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MedicineRequest } from '../../core/models/medremind.models';
import { MedicineService } from '../../core/services/medicine.service';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';

@Component({
  selector: 'app-medicine-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <div class="mr-page">
      <div class="header-row">
        <h1>{{ medicineId() ? 'Edit Medicine' : 'Add Medicine' }}</h1>
        <a mat-stroked-button class="mr-touch-btn" routerLink="/medicines">Back to medicines</a>
      </div>

      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }

      <section class="mr-card">
        <form [formGroup]="form" (ngSubmit)="submit()" class="med-form">
          <div class="two-col">
            <mat-form-field appearance="outline">
              <mat-label>Medicine name</mat-label>
              <input matInput formControlName="name" placeholder="e.g. Metformin" />
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <mat-error>Medicine name is required.</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Strength</mat-label>
              <input matInput formControlName="strength" placeholder="e.g. 500 mg" />
              @if (form.controls.strength.touched && form.controls.strength.invalid) {
                <mat-error>Strength is required.</mat-error>
              }
            </mat-form-field>
          </div>

          <div class="two-col">
            <mat-form-field appearance="outline">
              <mat-label>Tablets per dose</mat-label>
              <input matInput type="number" min="1" formControlName="tabletsPerDose" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Tablets in stock</mat-label>
              <input matInput type="number" min="0" formControlName="tabletsInStock" />
            </mat-form-field>
          </div>

          <div class="two-col">
            <mat-form-field appearance="outline">
              <mat-label>Start date</mat-label>
              <input matInput type="date" formControlName="startDate" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>End date (optional)</mat-label>
              <input matInput type="date" formControlName="endDate" />
            </mat-form-field>
          </div>

          <div class="times-section">
            <div class="times-header">
              <label>Daily dose times</label>
              <button type="button" mat-stroked-button class="mr-touch-btn" (click)="addTime('20:00')">
                <mat-icon>add</mat-icon>
                Add time
              </button>
            </div>

            <div class="times-list" formArrayName="dailyTimes">
              @for (ctrl of dailyTimesArray.controls; track $index) {
                <div class="time-row">
                  <mat-form-field appearance="outline">
                    <mat-label>Time {{ $index + 1 }}</mat-label>
                    <input matInput type="time" [formControlName]="$index" />
                  </mat-form-field>
                  @if (dailyTimesArray.length > 1) {
                    <button
                      type="button"
                      mat-icon-button
                      color="warn"
                      aria-label="Remove dose time"
                      (click)="removeTime($index)"
                    >
                      <mat-icon>delete</mat-icon>
                    </button>
                  }
                </div>
              }
            </div>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Instructions (optional, e.g. After breakfast)</mat-label>
            <textarea matInput rows="2" formControlName="instructions"></textarea>
          </mat-form-field>

          <div class="submit-row">
            <button
              mat-flat-button
              color="primary"
              class="mr-touch-btn"
              type="submit"
              [disabled]="saving()"
            >
              {{ saving() ? 'Saving...' : medicineId() ? 'Save changes' : 'Add medicine' }}
            </button>
          </div>
        </form>
      </section>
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
    .med-form {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 0.85rem;
    }
    .times-section {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .times-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 500;
    }
    .times-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .time-row {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }
    .submit-row {
      display: flex;
      justify-content: flex-end;
    }
  `,
})
export class MedicineFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly patientService = inject(PatientService);
  private readonly medicineService = inject(MedicineService);

  readonly medicineId = signal<number | null>(null);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    strength: ['', [Validators.required]],
    tabletsPerDose: [1, [Validators.required, Validators.min(1)]],
    tabletsInStock: [30, [Validators.required, Validators.min(0)]],
    startDate: [this.todayIso(), [Validators.required]],
    endDate: [''],
    instructions: [''],
    dailyTimes: this.fb.array<FormControl<string>>([
      this.fb.nonNullable.control('08:00', [Validators.required]),
    ]),
  });

  get dailyTimesArray(): FormArray<FormControl<string>> {
    return this.form.controls.dailyTimes;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const patient = this.patientService.selectedPatient();
    if (idParam && patient) {
      const id = Number(idParam);
      this.medicineId.set(id);
      this.medicineService.list(patient.id).subscribe({
        next: (list) => {
          const med = list.find((m) => m.id === id);
          if (!med) {
            this.errorMessage.set('Medicine not found.');
            return;
          }
          this.form.patchValue({
            name: med.name,
            strength: med.strength,
            tabletsPerDose: med.tabletsPerDose,
            tabletsInStock: med.tabletsInStock,
            startDate: med.startDate,
            endDate: med.endDate ?? '',
            instructions: med.instructions ?? '',
          });
          this.dailyTimesArray.clear();
          med.dailyTimes.forEach((t) =>
            this.dailyTimesArray.push(this.fb.nonNullable.control(t.slice(0, 5), [Validators.required]))
          );
        },
        error: (err) => this.errorMessage.set(extractFriendlyError(err)),
      });
    }
  }

  addTime(defaultTime = '12:00'): void {
    this.dailyTimesArray.push(this.fb.nonNullable.control(defaultTime, [Validators.required]));
  }

  removeTime(index: number): void {
    if (this.dailyTimesArray.length > 1) {
      this.dailyTimesArray.removeAt(index);
    }
  }

  submit(): void {
    const patient = this.patientService.selectedPatient();
    if (!patient) {
      this.errorMessage.set('Please create or select a patient profile first.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const payload: MedicineRequest = {
      name: raw.name.trim(),
      strength: raw.strength.trim(),
      tabletsPerDose: Number(raw.tabletsPerDose),
      tabletsInStock: Number(raw.tabletsInStock),
      startDate: raw.startDate,
      endDate: raw.endDate || null,
      instructions: raw.instructions || null,
      dailyTimes: raw.dailyTimes.map((t) => (t.length === 5 ? `${t}:00` : t)),
    };

    this.saving.set(true);
    this.errorMessage.set('');
    const id = this.medicineId();
    const op$ = id
      ? this.medicineService.update(patient.id, id, payload)
      : this.medicineService.create(patient.id, payload);

    op$.subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/medicines']);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  private todayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
