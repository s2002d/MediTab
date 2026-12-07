export type AccountType = 'PATIENT' | 'GUARDIAN';

export type DoseStatus = 'PENDING' | 'DUE' | 'TAKEN' | 'SKIPPED' | 'MISSED';
export type DoseTimeliness = 'ON_TIME' | 'LATE';
export type NotificationType =
  | 'DOSE_DUE'
  | 'DOSE_TAKEN_ON_TIME'
  | 'DOSE_TAKEN_LATE'
  | 'DOSE_MISSED'
  | 'LOW_STOCK'
  | 'CHANNELLING_TOMORROW';

export interface Account {
  id: number;
  email: string;
  fullName: string;
  accountType: AccountType;
}

export interface AuthResponse {
  token: string;
  account: Account;
}

export interface Patient {
  id: number;
  name: string;
  dateOfBirth: string | null;
  bloodGroup: string | null;
  allergies: string | null;
  conditions: string | null;
  patientPhone: string | null;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string | null;
}

export interface PatientRequest {
  name: string;
  dateOfBirth: string | null;
  bloodGroup: string | null;
  allergies: string | null;
  conditions: string | null;
  patientPhone: string | null;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string | null;
}

export interface Medicine {
  id: number;
  patientId: number;
  name: string;
  strength: string;
  tabletsPerDose: number;
  dailyTimes: string[];
  startDate: string;
  endDate: string | null;
  instructions: string | null;
  tabletsInStock: number;
  active: boolean;
  daysLeft: number;
  stockRunOutDate: string;
  lowStockWarning: boolean;
  runsOutBeforeChannelling: boolean;
  version: number;
}

export interface MedicineRequest {
  name: string;
  strength: string;
  tabletsPerDose: number;
  dailyTimes: string[];
  startDate: string;
  endDate: string | null;
  instructions: string | null;
  tabletsInStock: number;
}

export interface Dose {
  id: number;
  medicineId: number;
  medicineName: string;
  strength: string;
  tabletsPerDose: number;
  instructions: string | null;
  scheduledAt: string;
  status: DoseStatus;
  takenAt: string | null;
  takenTimeliness: DoseTimeliness | null;
  tabletsDeducted: number;
  canTakeNow: boolean;
  version: number;
}

export interface ChannellingAppointment {
  id: number;
  patientId: number;
  doctor: string;
  hospital: string;
  appointmentAt: string;
  notes: string | null;
  reminded: boolean;
}

export interface ChannellingRequest {
  doctor: string;
  hospital: string;
  appointmentAt: string;
  notes: string | null;
}

export interface TestResultItem {
  name: string;
  value: string;
  unit: string;
}

export interface ExtractedMedicineItem {
  name: string;
  strength: string;
  tabletsPerDose: number | null;
  dailyTimes: string[];
  instructions: string | null;
}

export interface ExtractedReportData {
  patientName: string | null;
  dateOfBirth: string | null;
  bloodGroup: string | null;
  allergies: string | null;
  conditions: string | null;
  testResults: TestResultItem[];
  medicines: ExtractedMedicineItem[];
  reportDate: string | null;
  nextVisitDate: string | null;
  doctor: string | null;
  hospital: string | null;
  summary: string | null;
}

export interface ExtractReportResponse {
  originalFilename: string;
  contentType: string;
  extracted: ExtractedReportData;
}

export interface ConfirmReportRequest {
  originalFilename: string;
  contentType: string;
  extracted: ExtractedReportData;
  applyProfileUpdates: boolean;
  createNextVisit: boolean;
}

export interface MedicalReport {
  id: number;
  patientId: number;
  reportDate: string | null;
  doctor: string | null;
  hospital: string | null;
  summary: string | null;
  originalFilename: string;
  contentType: string;
  extracted: ExtractedReportData;
  createdAt: string;
}

export interface AdherenceDay {
  date: string;
  takenCount: number;
  skippedCount: number;
  missedCount: number;
  pendingCount: number;
  adherencePercent: number | null;
}

export interface DashboardData {
  patient: Patient;
  todayDoses: Dose[];
  adherence7Days: AdherenceDay[];
  medicines: Medicine[];
  nextChannelling: ChannellingAppointment | null;
  latestReport: MedicalReport | null;
  unreadNotificationCount: number;
}

export interface AppNotification {
  id: number;
  patientId: number | null;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationFeed {
  unreadCount: number;
  items: AppNotification[];
}

export interface PushConfig {
  enabled: boolean;
  publicKey: string;
}
