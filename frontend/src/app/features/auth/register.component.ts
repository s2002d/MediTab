import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { AccountType } from '../../core/models/medremind.models';
import { extractFriendlyError } from '../../core/utils/error.util';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
  ],
  template: `
    <div class="auth-shell">
      <section class="mr-card auth-card" aria-labelledby="register-heading">
        <div class="brand-row">
          <mat-icon class="brand-icon" aria-hidden="true">favorite</mat-icon>
          <div>
            <h1 id="register-heading">Create MedRemind Account</h1>
            <p class="mr-muted">Choose whether you manage your own medicines or care for loved ones.</p>
          </div>
        </div>

        @if (errorMessage()) {
          <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <div class="role-group">
            <label class="role-label">Account type</label>
            <mat-button-toggle-group formControlName="accountType" aria-label="Account type">
              <mat-button-toggle value="PATIENT">Patient</mat-button-toggle>
              <mat-button-toggle value="GUARDIAN">Guardian / Family</mat-button-toggle>
            </mat-button-toggle-group>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Your full name</mat-label>
            <input matInput formControlName="fullName" autocomplete="name" />
            @if (form.controls.fullName.touched && form.controls.fullName.invalid) {
              <mat-error>Full name is required.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Email address</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <mat-error>Please enter a valid email address.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Password (at least 8 characters)</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="new-password" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <mat-error>Password must be at least 8 characters.</mat-error>
            }
          </mat-form-field>

          <button
            mat-flat-button
            color="primary"
            class="mr-touch-btn"
            type="submit"
            [disabled]="submitting()"
          >
            {{ submitting() ? 'Creating account...' : 'Create account' }}
          </button>
        </form>

        <p class="switch-link">
          Already have an account?
          <a routerLink="/login">Sign in</a>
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
      max-width: 480px;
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
      font-size: 1.45rem;
    }
    .brand-row p {
      margin: 0.2rem 0 0;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .role-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      margin-bottom: 0.25rem;
    }
    .role-label {
      font-weight: 500;
    }
    .switch-link {
      margin: 1.25rem 0 0;
      text-align: center;
    }
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    accountType: ['PATIENT' as AccountType, [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set('');
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/patients']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(extractFriendlyError(err, 'Could not create account.'));
      },
    });
  }
}
