import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { signal } from '@angular/core';
import { DashboardComponent } from './dashboard.component';
import { PatientService } from '../../core/services/patient.service';
import { DashboardData, Patient } from '../../core/models/medremind.models';

describe('DashboardComponent', () => {
  const samplePatient: Patient = {
    id: 1,
    name: 'Amara Silva',
    dateOfBirth: '1954-04-12',
    bloodGroup: 'O+',
    allergies: 'Penicillin',
    conditions: 'Diabetes',
    patientPhone: '+94771112233',
    guardianName: 'Kasun Silva',
    guardianEmail: 'kasun@example.com',
    guardianPhone: '+94774445566',
  };

  const sampleDashboard: DashboardData = {
    patient: samplePatient,
    todayDoses: [
      {
        id: 10,
        medicineId: 5,
        medicineName: 'Metformin',
        strength: '500 mg',
        tabletsPerDose: 1,
        instructions: 'After breakfast',
        scheduledAt: '2026-12-07T08:00:00',
        status: 'DUE',
        takenAt: null,
        takenTimeliness: null,
        tabletsDeducted: 0,
        canTakeNow: true,
        version: 0,
      },
    ],
    adherence7Days: [
      { date: '2026-12-01', takenCount: 2, skippedCount: 0, missedCount: 0, pendingCount: 0, adherencePercent: 100 },
      { date: '2026-12-02', takenCount: 1, skippedCount: 0, missedCount: 1, pendingCount: 0, adherencePercent: 50 },
      { date: '2026-12-03', takenCount: 2, skippedCount: 0, missedCount: 0, pendingCount: 0, adherencePercent: 100 },
      { date: '2026-12-04', takenCount: 2, skippedCount: 0, missedCount: 0, pendingCount: 0, adherencePercent: 100 },
      { date: '2026-12-05', takenCount: 2, skippedCount: 0, missedCount: 0, pendingCount: 0, adherencePercent: 100 },
      { date: '2026-12-06', takenCount: 2, skippedCount: 0, missedCount: 0, pendingCount: 0, adherencePercent: 100 },
      { date: '2026-12-07', takenCount: 0, skippedCount: 0, missedCount: 0, pendingCount: 1, adherencePercent: null },
    ],
    medicines: [
      {
        id: 5,
        patientId: 1,
        name: 'Metformin',
        strength: '500 mg',
        tabletsPerDose: 1,
        dailyTimes: ['08:00:00', '20:00:00'],
        startDate: '2026-12-01',
        endDate: null,
        instructions: 'After breakfast',
        tabletsInStock: 8,
        active: true,
        daysLeft: 4,
        stockRunOutDate: '2026-12-11',
        lowStockWarning: true,
        runsOutBeforeChannelling: false,
        version: 0,
      },
    ],
    nextChannelling: {
      id: 2,
      patientId: 1,
      doctor: 'Dr. Perera',
      hospital: 'Asiri Central',
      appointmentAt: '2026-12-15T10:00:00',
      notes: 'Bring HbA1c report',
      reminded: false,
    },
    latestReport: {
      id: 3,
      patientId: 1,
      reportDate: '2026-12-01',
      doctor: 'Dr. Perera',
      hospital: 'Asiri Central',
      summary: 'Fasting blood sugar 112 mg/dL.',
      originalFilename: 'lab.pdf',
      contentType: 'application/pdf',
      extracted: {
        patientName: 'Amara Silva',
        dateOfBirth: null,
        bloodGroup: null,
        allergies: null,
        conditions: null,
        testResults: [],
        medicines: [],
        reportDate: '2026-12-01',
        nextVisitDate: null,
        doctor: 'Dr. Perera',
        hospital: 'Asiri Central',
        summary: 'Fasting blood sugar 112 mg/dL.',
      },
      createdAt: '2026-12-01T10:00:00',
    },
    unreadNotificationCount: 3,
  };

  let httpMock: HttpTestingController;
  let selectedSignal = signal<Patient | null>(samplePatient);

  beforeEach(async () => {
    selectedSignal = signal<Patient | null>(samplePatient);
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SwPush, useValue: { isEnabled: false } },
        {
          provide: PatientService,
          useValue: {
            patients: signal([samplePatient]).asReadonly(),
            selectedPatient: selectedSignal.asReadonly(),
            loadPatients: () => ({ subscribe: () => {} }),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders doses, stock warnings, channelling, report summary, and unread badge', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne('http://localhost:8080/api/patients/1/dashboard');
    req.flush(sampleDashboard);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain("Amara Silva's Care Today");
    expect(text).toContain('Metformin (500 mg)');
    expect(text).toContain('Due');
    expect(text).toContain('8 tablets · 4 day(s) left');
    expect(text).toContain('Dr. Perera');
    expect(text).toContain('Fasting blood sugar 112 mg/dL.');
    expect(text).toContain('3');
  });

  it('calls take endpoint when Take button is clicked', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:8080/api/patients/1/dashboard').flush(sampleDashboard);
    fixture.detectChanges();

    const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
    const takeBtn = buttons.find((b) => b.textContent?.includes('Take'));
    expect(takeBtn).toBeTruthy();
    takeBtn!.click();

    const takeReq = httpMock.expectOne('http://localhost:8080/api/patients/1/doses/10/take');
    expect(takeReq.request.method).toBe('POST');
    takeReq.flush({ ...sampleDashboard.todayDoses[0], status: 'TAKEN' });

    httpMock.expectOne('http://localhost:8080/api/patients/1/dashboard').flush(sampleDashboard);
  });

  it('shows friendly empty state when no patient is selected', () => {
    selectedSignal.set(null);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No patient selected');
  });
});
