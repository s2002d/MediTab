import { Component, effect, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  ConfirmReportRequest,
  ExtractReportResponse,
  ExtractedReportData,
  MedicalReport,
} from '../../core/models/medremind.models';
import { PatientService } from '../../core/services/patient.service';
import { ReportService } from '../../core/services/report.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-report-upload',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    EmptyStateComponent,
  ],
  template: `
    <div class="mr-page">
      <h1>Medical Reports</h1>
      <p class="mr-muted">
        Upload a PDF, JPG, PNG, or WebP report (max 5 MB). Review and edit extracted details before saving.
      </p>

      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }
      @if (successMessage()) {
        <div class="mr-success-banner" role="status">{{ successMessage() }}</div>
      }

      @if (!selectedPatient()) {
        <app-empty-state
          icon="person_add"
          title="Select or create a patient first"
          actionLabel="Go to patients"
          (action)="goPatients()"
        />
      } @else {
        <section class="mr-card upload-card" aria-labelledby="upload-heading">
          <h2 id="upload-heading">Upload &amp; Read Report</h2>
          <p class="mr-muted">
            The AI extracts visible facts only without guessing, diagnosing, or giving medical advice.
          </p>

          <div class="file-row">
            <input
              #fileInput
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              (change)="onFileSelected($event)"
            />
            @if (selectedFile()) {
              <span class="mr-muted">Selected: {{ selectedFile()!.name }}</span>
            }
          </div>

          <mat-checkbox [checked]="consentGiven()" (change)="consentGiven.set($event.checked)">
            I consent to send this medical report file to the backend AI service for structured extraction.
          </mat-checkbox>

          <div class="upload-actions">
            <button
              mat-flat-button
              color="primary"
              class="mr-touch-btn"
              [disabled]="extracting() || !selectedFile() || !consentGiven()"
              (click)="extract()"
            >
              <mat-icon>document_scanner</mat-icon>
              {{ extracting() ? 'Reading report...' : 'Extract data for review' }}
            </button>

            <button mat-stroked-button class="mr-touch-btn" (click)="startManualReview()">
              Enter manually instead
            </button>
          </div>
        </section>

        @if (pendingMeta()) {
          <section class="mr-card review-card" aria-labelledby="review-heading">
            <h2 id="review-heading">Review Extracted Report (Not Saved Yet)</h2>
            <p class="mr-muted">Edit any field below, then confirm to save.</p>

            <form [formGroup]="reviewForm" (ngSubmit)="confirmSave()" class="review-form">
              <div class="two-col">
                <mat-form-field appearance="outline">
                  <mat-label>Patient name</mat-label>
                  <input matInput formControlName="patientName" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Date of birth</mat-label>
                  <input matInput type="date" formControlName="dateOfBirth" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Blood group</mat-label>
                  <input matInput formControlName="bloodGroup" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Report date</mat-label>
                  <input matInput type="date" formControlName="reportDate" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Next visit date</mat-label>
                  <input matInput type="date" formControlName="nextVisitDate" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Doctor</mat-label>
                  <input matInput formControlName="doctor" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Hospital</mat-label>
                  <input matInput formControlName="hospital" />
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline">
                <mat-label>Allergies</mat-label>
                <textarea matInput rows="2" formControlName="allergies"></textarea>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Conditions</mat-label>
                <textarea matInput rows="2" formControlName="conditions"></textarea>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Summary</mat-label>
                <textarea matInput rows="3" formControlName="summary"></textarea>
              </mat-form-field>

              <div class="sub-block">
                <div class="sub-head">
                  <h3>Test Results</h3>
                  <button type="button" mat-stroked-button class="mr-touch-btn" (click)="addTestResult()">
                    Add test result
                  </button>
                </div>
                <div formArrayName="testResults" class="sub-list">
                  @for (ctrl of testResultsArray.controls; track $index) {
                    <div [formGroupName]="$index" class="three-col">
                      <mat-form-field appearance="outline">
                        <mat-label>Test name</mat-label>
                        <input matInput formControlName="name" />
                      </mat-form-field>
                      <mat-form-field appearance="outline">
                        <mat-label>Value</mat-label>
                        <input matInput formControlName="value" />
                      </mat-form-field>
                      <mat-form-field appearance="outline">
                        <mat-label>Unit</mat-label>
                        <input matInput formControlName="unit" />
                      </mat-form-field>
                    </div>
                  }
                </div>
              </div>

              <div class="sub-block">
                <div class="sub-head">
                  <h3>Medicines Listed</h3>
                  <button type="button" mat-stroked-button class="mr-touch-btn" (click)="addMedicineItem()">
                    Add medicine row
                  </button>
                </div>
                <div formArrayName="medicines" class="sub-list">
                  @for (ctrl of medicinesArray.controls; track $index) {
                    <div [formGroupName]="$index" class="three-col">
                      <mat-form-field appearance="outline">
                        <mat-label>Medicine</mat-label>
                        <input matInput formControlName="name" />
                      </mat-form-field>
                      <mat-form-field appearance="outline">
                        <mat-label>Strength</mat-label>
                        <input matInput formControlName="strength" />
                      </mat-form-field>
                      <mat-form-field appearance="outline">
                        <mat-label>Instructions</mat-label>
                        <input matInput formControlName="instructions" />
                      </mat-form-field>
                    </div>
                  }
                </div>
              </div>

              <div class="confirm-options">
                <mat-checkbox formControlName="applyProfileUpdates">
                  Also update patient profile (blood group, allergies, conditions, DOB) where filled
                </mat-checkbox>
                <mat-checkbox formControlName="createNextVisit">
                  Also add next visit date as a channelling appointment (if set)
                </mat-checkbox>
              </div>

              <div class="upload-actions">
                <button
                  mat-flat-button
                  color="primary"
                  class="mr-touch-btn"
                  type="submit"
                  [disabled]="saving()"
                >
                  <mat-icon>save</mat-icon>
                  {{ saving() ? 'Saving...' : 'Confirm and save report' }}
                </button>
                <button
                  type="button"
                  mat-stroked-button
                  class="mr-touch-btn"
                  (click)="pendingMeta.set(null)"
                >
                  Discard
                </button>
              </div>
            </form>
          </section>
        }

        <section class="history-section" aria-labelledby="history-heading">
          <h2 id="history-heading">Saved Reports</h2>
          @if (reports().length === 0) {
            <div class="mr-card">
              <p class="mr-muted">No reports saved yet for {{ selectedPatient()!.name }}.</p>
            </div>
          } @else {
            <div class="report-list">
              @for (rep of reports(); track rep.id) {
                <article class="mr-card">
                  <div class="rep-head">
                    <h3>{{ rep.originalFilename }}</h3>
                    <span class="mr-muted">{{ rep.reportDate ?? rep.createdAt.slice(0, 10) }}</span>
                  </div>
                  @if (rep.doctor || rep.hospital) {
                    <p class="mr-muted">{{ rep.doctor }} {{ rep.hospital ? '· ' + rep.hospital : '' }}</p>
                  }
                  @if (rep.summary) {
                    <p>{{ rep.summary }}</p>
                  }
                  @if (rep.extracted.testResults.length > 0) {
                    <p>
                      <strong>Tests:</strong>
                      @for (t of rep.extracted.testResults; track $index) {
                        <span>{{ t.name }}: {{ t.value }} {{ t.unit }}{{ $last ? '' : '; ' }}</span>
                      }
                    </p>
                  }
                </article>
              }
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: `
    h1 {
      margin: 0 0 0.25rem;
    }
    .upload-card,
    .review-card {
      margin-top: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .file-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }
    .upload-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .review-form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 0.65rem;
    }
    .three-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 0.65rem;
    }
    .sub-block {
      border-top: 1px solid var(--mr-border);
      padding-top: 0.75rem;
    }
    .sub-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }
    .sub-head h3 {
      margin: 0;
    }
    .sub-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .confirm-options {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .history-section {
      margin-top: 1.5rem;
    }
    .report-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .rep-head {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
    }
    .rep-head h3 {
      margin: 0;
    }
  `,
})
export class ReportUploadComponent {
  private readonly fb = inject(FormBuilder);
  private readonly patientService = inject(PatientService);
  private readonly reportService = inject(ReportService);
  private readonly router = inject(Router);

  readonly selectedPatient = this.patientService.selectedPatient;
  readonly selectedFile = signal<File | null>(null);
  readonly consentGiven = signal(false);
  readonly extracting = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly reports = signal<MedicalReport[]>([]);
  readonly pendingMeta = signal<{ originalFilename: string; contentType: string } | null>(null);

  readonly reviewForm = this.fb.group({
    patientName: [''],
    dateOfBirth: [''],
    bloodGroup: [''],
    reportDate: [''],
    nextVisitDate: [''],
    doctor: [''],
    hospital: [''],
    allergies: [''],
    conditions: [''],
    summary: [''],
    applyProfileUpdates: [false],
    createNextVisit: [false],
    testResults: this.fb.array<FormGroup>([]),
    medicines: this.fb.array<FormGroup>([]),
  });

  get testResultsArray(): FormArray<FormGroup> {
    return this.reviewForm.controls.testResults;
  }

  get medicinesArray(): FormArray<FormGroup> {
    return this.reviewForm.controls.medicines;
  }

  constructor() {
    effect(() => {
      const patient = this.selectedPatient();
      if (patient) {
        this.loadReports(patient.id);
      } else {
        this.reports.set([]);
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.errorMessage.set('');
    this.successMessage.set('');
    if (file && file.size > 5 * 1024 * 1024) {
      this.selectedFile.set(null);
      this.errorMessage.set('Report file must be 5 MB or smaller.');
      return;
    }
    this.selectedFile.set(file);
    this.consentGiven.set(false);
  }

  extract(): void {
    const patient = this.selectedPatient();
    const file = this.selectedFile();
    if (!patient || !file || !this.consentGiven()) return;

    this.extracting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.reportService.extract(patient.id, file, true).subscribe({
      next: (res: ExtractReportResponse) => {
        this.extracting.set(false);
        this.populateReviewForm(res.originalFilename, res.contentType, res.extracted);
        this.consentGiven.set(false);
      },
      error: (err) => {
        this.extracting.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  startManualReview(): void {
    const empty: ExtractedReportData = {
      patientName: this.selectedPatient()?.name ?? null,
      dateOfBirth: null,
      bloodGroup: null,
      allergies: null,
      conditions: null,
      testResults: [],
      medicines: [],
      reportDate: null,
      nextVisitDate: null,
      doctor: null,
      hospital: null,
      summary: null,
    };
    this.populateReviewForm('manual-entry.json', 'application/json', empty);
  }

  addTestResult(name = '', value = '', unit = ''): void {
    this.testResultsArray.push(
      this.fb.group({
        name: [name],
        value: [value],
        unit: [unit],
      })
    );
  }

  addMedicineItem(name = '', strength = '', instructions = ''): void {
    this.medicinesArray.push(
      this.fb.group({
        name: [name],
        strength: [strength],
        instructions: [instructions],
      })
    );
  }

  confirmSave(): void {
    const patient = this.selectedPatient();
    const meta = this.pendingMeta();
    if (!patient || !meta) return;

    const raw = this.reviewForm.getRawValue();
    const payload: ConfirmReportRequest = {
      originalFilename: meta.originalFilename,
      contentType: meta.contentType,
      applyProfileUpdates: Boolean(raw.applyProfileUpdates),
      createNextVisit: Boolean(raw.createNextVisit),
      extracted: {
        patientName: raw.patientName || null,
        dateOfBirth: raw.dateOfBirth || null,
        bloodGroup: raw.bloodGroup || null,
        allergies: raw.allergies || null,
        conditions: raw.conditions || null,
        reportDate: raw.reportDate || null,
        nextVisitDate: raw.nextVisitDate || null,
        doctor: raw.doctor || null,
        hospital: raw.hospital || null,
        summary: raw.summary || null,
        testResults: (raw.testResults as Array<{ name: string; value: string; unit: string }>).filter(
          (t) => t.name || t.value
        ),
        medicines: (raw.medicines as Array<{ name: string; strength: string; instructions: string }>)
          .filter((m) => m.name)
          .map((m) => ({
            name: m.name,
            strength: m.strength,
            tabletsPerDose: null,
            dailyTimes: [],
            instructions: m.instructions || null,
          })),
      },
    };

    this.saving.set(true);
    this.errorMessage.set('');
    this.reportService.confirmAndSave(patient.id, payload).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.pendingMeta.set(null);
        this.reports.update((list) => [saved, ...list]);
        this.successMessage.set('Medical report saved.');
        if (payload.applyProfileUpdates) {
          this.patientService.loadPatients().subscribe();
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(extractFriendlyError(err));
      },
    });
  }

  goPatients(): void {
    this.router.navigate(['/patients']);
  }

  private populateReviewForm(
    originalFilename: string,
    contentType: string,
    data: ExtractedReportData
  ): void {
    this.pendingMeta.set({ originalFilename, contentType });
    this.reviewForm.patchValue({
      patientName: data.patientName ?? '',
      dateOfBirth: data.dateOfBirth ?? '',
      bloodGroup: data.bloodGroup ?? '',
      reportDate: data.reportDate ?? '',
      nextVisitDate: data.nextVisitDate ?? '',
      doctor: data.doctor ?? '',
      hospital: data.hospital ?? '',
      allergies: data.allergies ?? '',
      conditions: data.conditions ?? '',
      summary: data.summary ?? '',
      applyProfileUpdates: false,
      createNextVisit: false,
    });
    this.testResultsArray.clear();
    data.testResults.forEach((t) => this.addTestResult(t.name, t.value, t.unit));
    this.medicinesArray.clear();
    data.medicines.forEach((m) =>
      this.addMedicineItem(m.name, m.strength, m.instructions ?? '')
    );
  }

  private loadReports(patientId: number): void {
    this.reportService.list(patientId).subscribe({
      next: (list) => this.reports.set(list),
      error: (err) => this.errorMessage.set(extractFriendlyError(err)),
    });
  }
}
