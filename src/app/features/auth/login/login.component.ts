import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../../core/services/auth.service';
import { AlertService } from '../../../core/services/alert.service';
import { extractApiError } from '../../../core/models/api-result.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  template: `
    <div class="auth-wrapper">
      <div class="auth-container">
        <!-- Hero section with product benefits -->
        <div class="auth-hero">
          <div class="brand-badge">
            <img src="finledger-logo.svg" alt="FinLedger logo" class="brand-logo" />
            <span class="brand-name">FinLedger</span>
          </div>
          <h1 class="hero-title">Smart Enterprise Expense &amp; Workflow Platform</h1>
          <p class="hero-desc">Streamline multi-tenant corporate expense reporting, policy enforcement, and multi-tier approval chains.</p>

          <div class="feature-list">
            <div class="feature-item">
              <mat-icon class="feature-icon">verified_user</mat-icon>
              <span>Strict multi-tenant PostgreSQL data isolation</span>
            </div>
            <div class="feature-item">
              <mat-icon class="feature-icon">speed</mat-icon>
              <span>Real-time category limits &amp; automatic escalation</span>
            </div>
            <div class="feature-item">
              <mat-icon class="feature-icon">fact_check</mat-icon>
              <span>Auditable manager and finance approval workflow</span>
            </div>
          </div>
        </div>

        <!-- Login Card -->
        <mat-card class="auth-card">
          <mat-card-header>
            <div class="card-header-wrapper">
              <div class="card-icon-circle">
                <mat-icon color="primary">lock_open</mat-icon>
              </div>
              <div>
                <mat-card-title>Sign In</mat-card-title>
                <mat-card-subtitle>Access your company workspace</mat-card-subtitle>
              </div>
            </div>
          </mat-card-header>

          <mat-card-content>
            @if (errorMessage()) {
              <div class="error-banner">
                <mat-icon class="error-icon">error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Work Email</mat-label>
                <input matInput type="email" formControlName="email" placeholder="admin@acme.com" maxlength="200" />
                <mat-icon matPrefix class="input-icon">mail_outline</mat-icon>
                @if (form.controls.email.hasError('required')) {
                  <mat-error>Work email is required.</mat-error>
                } @else if (form.controls.email.hasError('email')) {
                  <mat-error>Enter a valid email address.</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Password</mat-label>
                <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" maxlength="100" />
                <mat-icon matPrefix class="input-icon">lock_outline</mat-icon>
                <button
                  mat-icon-button
                  matSuffix
                  type="button"
                  (click)="hidePassword.set(!hidePassword())"
                  [matTooltip]="hidePassword() ? 'Show password' : 'Hide password'"
                  matTooltipPosition="above"
                >
                  <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
                @if (form.controls.password.hasError('required')) {
                  <mat-error>Password is required.</mat-error>
                } @else if (form.controls.password.hasError('minlength')) {
                  <mat-error>Password must be at least 6 characters.</mat-error>
                }
              </mat-form-field>

              <button
                mat-flat-button
                color="primary"
                type="submit"
                [disabled]="form.invalid || loading()"
                class="submit-btn"
                matTooltip="Click to sign in to your workspace"
                matTooltipPosition="above"
              >
                @if (loading()) {
                  <mat-spinner diameter="20" class="btn-spinner"></mat-spinner>
                } @else {
                  <span class="btn-content">
                    <mat-icon class="btn-icon">login</mat-icon>
                    <span>Sign In</span>
                  </span>
                }
              </button>
            </form>
          </mat-card-content>

          <mat-card-actions align="end" class="auth-footer">
            <span class="footer-text">New organization?</span>
            <a
              mat-stroked-button
              color="primary"
              routerLink="/register"
              matTooltip="Register a new company workspace"
              matTooltipPosition="above"
            >
              <mat-icon>add_business</mat-icon>
              Create Workspace
            </a>
          </mat-card-actions>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: radial-gradient(circle at 10% 20%, #f5f3ff 0%, #ede9fe 40%, #e0e7ff 100%);
    }
    .auth-container {
      width: 100%;
      max-width: 960px;
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 36px;
      align-items: center;
    }
    @media (max-width: 768px) {
      .auth-container {
        grid-template-columns: 1fr;
        max-width: 460px;
      }
      .auth-hero {
        text-align: center;
      }
      .brand-badge {
        justify-content: center;
      }
      .feature-list {
        display: none !important;
      }
    }
    .auth-hero {
      padding: 12px;
    }
    .brand-badge {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px;
      background: #ffffff;
      border-radius: 999px;
      box-shadow: 0 2px 8px rgba(124, 58, 237, 0.15);
      margin-bottom: 20px;
    }
    .brand-logo {
      width: 28px;
      height: 28px;
      border-radius: 7px;
      display: block;
    }
    .brand-name {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.5px;
      background: linear-gradient(135deg, #6d28d9, #8b5cf6);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hero-title {
      font-size: 32px;
      font-weight: 800;
      line-height: 1.25;
      color: #0f172a;
      margin: 0 0 14px;
    }
    .hero-desc {
      font-size: 15px;
      line-height: 1.6;
      color: #475569;
      margin: 0 0 24px;
    }
    .feature-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .feature-item {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 14px;
      font-weight: 500;
      color: #334155;
    }
    .feature-icon {
      color: #7c3aed;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }
    .auth-card {
      padding: 20px 24px;
      border-radius: 16px !important;
      background: #ffffff;
      border: 1px solid rgba(124, 58, 237, 0.15) !important;
      box-shadow: 0 10px 25px -5px rgba(109, 40, 217, 0.15), 0 8px 10px -6px rgba(109, 40, 217, 0.1) !important;
    }
    .card-header-wrapper {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 8px;
    }
    .card-icon-circle {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #ede9fe;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card-icon-circle mat-icon {
      color: #6d28d9;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 16px;
    }
    .full-width {
      width: 100%;
    }
    .input-icon {
      color: #7c3aed;
      margin-right: 8px;
    }
    .submit-btn {
      height: 48px;
      font-size: 16px;
      border-radius: 10px !important;
      margin-top: 6px;
    }
    .btn-content {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      vertical-align: middle;
    }
    .btn-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
      line-height: 20px;
      margin: 0;
    }
    .btn-spinner {
      margin: 0 auto;
    }
    .error-banner {
      background: #fee2e2;
      color: #b91c1c;
      padding: 10px 14px;
      border-radius: 8px;
      margin-top: 12px;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .error-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .auth-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid #f1f5f9;
      flex-wrap: wrap;
      gap: 8px;
    }
    .footer-text {
      font-size: 13px;
      color: #64748b;
    }
  `],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly hidePassword = signal(true);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
  });

  // Authenticate user credentials and redirect with toast feedback
  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    const { email, password } = this.form.getRawValue();
    this.auth.login({ email, password }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          AlertService.toast('Welcome back! Signed in successfully.');
          this.router.navigate(['/dashboard']);
        } else {
          const failure = res.failures[0] ?? 'Login failed.';
          this.errorMessage.set(failure);
          AlertService.alert('Sign In Failed', failure, 'error');
          this.loading.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        const message = extractApiError(err, 'Invalid email or password.');
        this.errorMessage.set(message);
        AlertService.alert('Sign In Error', message, 'error');
        this.loading.set(false);
      },
    });
  }
}
