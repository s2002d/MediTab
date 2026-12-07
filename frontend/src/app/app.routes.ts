import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'patients',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/patients/patient-list.component').then((m) => m.PatientListComponent),
  },
  {
    path: 'medicines',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/medicines/medicine-list.component').then((m) => m.MedicineListComponent),
  },
  {
    path: 'medicines/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/medicines/medicine-form.component').then((m) => m.MedicineFormComponent),
  },
  {
    path: 'medicines/:id/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/medicines/medicine-form.component').then((m) => m.MedicineFormComponent),
  },
  {
    path: 'channelling',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/channelling/channelling-list.component').then(
        (m) => m.ChannellingListComponent
      ),
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reports/report-upload.component').then((m) => m.ReportUploadComponent),
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/notifications/notification-list.component').then(
        (m) => m.NotificationListComponent
      ),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/settings/account-privacy.component').then(
        (m) => m.AccountPrivacyComponent
      ),
  },
  { path: '**', redirectTo: 'dashboard' },
];
