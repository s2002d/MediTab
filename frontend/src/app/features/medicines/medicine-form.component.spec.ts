import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { MedicineFormComponent } from './medicine-form.component';
import { PatientService } from '../../core/services/patient.service';
import { Patient } from '../../core/models/medremind.models';

describe('MedicineFormComponent', () => {
  const samplePatient: Patient = {
    id: 1,
    name: 'Amara Silva',
    dateOfBirth: '1954-04-12',
    bloodGroup: 'O+',
    allergies: null,
    conditions: null,
    patientPhone: null,
    guardianName: 'Kasun Silva',
    guardianEmail: 'kasun@example.com',
    guardianPhone: null,
  };

  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicineFormComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PatientService,
          useValue: {
            selectedPatient: signal<Patient | null>(samplePatient).asReadonly(),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('adds daily times and submits a new medicine payload', () => {
    const fixture = TestBed.createComponent(MedicineFormComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.patchValue({
      name: 'Atorvastatin',
      strength: '20 mg',
      tabletsPerDose: 1,
      tabletsInStock: 30,
      startDate: '2026-12-07',
      instructions: 'After dinner',
    });
    component.addTime('21:00');
    expect(component.dailyTimesArray.length).toBe(2);

    component.submit();

    const req = httpMock.expectOne('http://localhost:8080/api/patients/1/medicines');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Atorvastatin',
      strength: '20 mg',
      tabletsPerDose: 1,
      tabletsInStock: 30,
      startDate: '2026-12-07',
      endDate: null,
      instructions: 'After dinner',
      dailyTimes: ['08:00:00', '21:00:00'],
    });
    req.flush({ id: 99 });
  });

  it('does not submit when required fields are missing', () => {
    const fixture = TestBed.createComponent(MedicineFormComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.submit();
    expect(component.form.invalid).toBe(true);
    httpMock.expectNone('http://localhost:8080/api/patients/1/medicines');
  });
});
