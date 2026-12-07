import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { PatientService } from '../../core/services/patient.service';
import { extractFriendlyError } from '../../core/utils/error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
  ],
  template: `
    <div class="auth-shell">
      <section class="mr-card auth-card" aria-labelledby="login-heading">
        <div class="brand-row">
          <mat-icon class="brand-icon" aria-hidden="true">medication</mat-icon>
          <div>
            <h1 id="login-heading">Sign in to MedRemind</h1>
            <p class="mr-muted">Keep medicines on schedule for you and your family.</p>
          </div>
        </div>

        @if (errorMessage()) {
          <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <mat-form-field appearance="outline">
            <mat-label>Email address</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <mat-error>Please enter a valid email address.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Password</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="current-password" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <mat-error>Password is required.</mat-error>
            }
          </mat-form-field>

          <button
            mat-flat-button
            color="primary"
            class="mr-touch-btn"
            type="submit"
            [disabled]="submitting()"
          >
            {{ submitting() ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <p class="switch-link">
          New to MedRemind?
          <a routerLink="/register">Create an account</a>
        </p>
      </section>
    </div>
  `,
  styles: `
    .auth-shell {
      min-height: calc(100vh - 80px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .auth-card {
      width: 100%;
      max-width: 460px;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      margin-bottom: 1.25rem;
    }
    .brand-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: var(--mr-primary);
    }
    h1 {
      margin: 0;
      font-size: 1.5rem;
    }
    .brand-row p {
      margin: 0.2rem 0 0;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .switch-link {
      margin: 1.25rem 0 0;
      text-align: center;
    }
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly patientService = inject(PatientService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.patientService.loadPatients().subscribe({
          next: (patients) => {
            this.submitting.set(false);
            this.router.navigate([patients.length > 0 ? '/dashboard' : '/patients']);
          },
          error: () => {
            this.submitting.set(false);
            this.router.navigate(['/dashboard']);
          },
        });
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(extractFriendlyError(err, 'Invalid email or password.'));
      },
    });
  }
}
