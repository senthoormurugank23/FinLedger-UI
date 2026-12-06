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
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../../core/models/api-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { AlertService } from '../../../core/services/alert.service';
import { passwordMatchValidator } from '../../../core/validators/password-match.validator';

interface CountryOption {
  code: string;
  name: string;
  currency: string;
}

const COUNTRIES: CountryOption[] = [
  { code: 'IN', name: 'India', currency: 'INR' },
  { code: 'US', name: 'United States', currency: 'USD' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP' },
  { code: 'EU', name: 'European Union', currency: 'EUR' },
  { code: 'SG', name: 'Singapore', currency: 'SGD' },
];

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  template: `
    <div class="auth-wrapper">
      <div class="auth-container">
        <!-- Hero section -->
        <div class="auth-hero">
          <div class="brand-badge">
            <img src="finledger-logo.svg" alt="FinLedger logo" class="brand-logo" />
            <span class="brand-name">FinLedger Setup</span>
          </div>
          <h1 class="hero-title">Onboard Your Organization</h1>
          <p class="hero-desc">Create your dedicated tenant workspace. Automatically provisions standard approval limits, multi-tier roles, and master expense categories.</p>

          <div class="feature-list">
            <div class="feature-item">
              <mat-icon class="feature-icon">domain</mat-icon>
              <span>Automated tenant provisioning &amp; role seeding</span>
            </div>
            <div class="feature-item">
              <mat-icon class="feature-icon">currency_exchange</mat-icon>
              <span>Region-aware currency and approval policies</span>
            </div>
            <div class="feature-item">
              <mat-icon class="feature-icon">admin_panel_settings</mat-icon>
              <span>Full TenantAdmin control right after registration</span>
            </div>
          </div>
        </div>

        <!-- Registration Card -->
        <mat-card class="auth-card">
          <mat-card-header>
            <div class="card-header-wrapper">
              <div class="card-icon-circle">
                <mat-icon color="primary">domain_add</mat-icon>
              </div>
              <div>
                <mat-card-title>Create Company Workspace</mat-card-title>
                <mat-card-subtitle>Set up your multi-tenant account</mat-card-subtitle>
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
                <mat-label>Company Name</mat-label>
                <input matInput formControlName="companyName" placeholder="Acme Technologies Ltd" maxlength="150" />
                <mat-icon matPrefix class="input-icon">business</mat-icon>
                @if (form.controls.companyName.hasError('required')) {
                  <mat-error>Company name is required.</mat-error>
                } @else if (form.controls.companyName.hasError('minlength')) {
                  <mat-error>Company name must be at least 2 characters.</mat-error>
                }
              </mat-form-field>

              <div class="two-col">
                <mat-form-field appearance="outline">
                  <mat-label>Country</mat-label>
                  <mat-select formControlName="countryCode" (selectionChange)="onCountryChange($event.value)">
                    @for (c of countries; track c.code) {
                      <mat-option [value]="c.code">{{ c.name }} ({{ c.currency }})</mat-option>
                    }
                  </mat-select>
                  <mat-icon matPrefix class="input-icon">public</mat-icon>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Operating Currency</mat-label>
                  <input matInput formControlName="defaultCurrency" readonly />
                  <mat-icon matPrefix class="input-icon">payments</mat-icon>
                </mat-form-field>
              </div>

              <div class="two-col">
                <mat-form-field appearance="outline">
                  <mat-label>First Name</mat-label>
                  <input matInput formControlName="firstName" placeholder="Jane" maxlength="100" />
                  <mat-icon matPrefix class="input-icon">person_outline</mat-icon>
                  @if (form.controls.firstName.hasError('required')) {
                    <mat-error>First name is required.</mat-error>
                  } @else if (form.controls.firstName.hasError('minlength')) {
                    <mat-error>At least 2 characters.</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Last Name</mat-label>
                  <input matInput formControlName="lastName" placeholder="Doe" maxlength="100" />
                  @if (form.controls.lastName.hasError('required')) {
                    <mat-error>Last name is required.</mat-error>
                  } @else if (form.controls.lastName.hasError('minlength')) {
                    <mat-error>At least 2 characters.</mat-error>
                  }
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Admin Work Email</mat-label>
                <input matInput type="email" formControlName="email" placeholder="jane@company.com" maxlength="200" />
                <mat-icon matPrefix class="input-icon">mail_outline</mat-icon>
                @if (form.controls.email.hasError('required')) {
                  <mat-error>Work email is required.</mat-error>
                } @else if (form.controls.email.hasError('email')) {
                  <mat-error>Enter a valid email address.</mat-error>
                }
              </mat-form-field>

              <div class="two-col">
                <mat-form-field appearance="outline">
                  <mat-label>Password (min 6 chars)</mat-label>
                  <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" maxlength="100" />
                  <button
                    mat-icon-button
                    matSuffix
                    type="button"
                    (click)="hidePassword.set(!hidePassword())"
                    [matTooltip]="hidePassword() ? 'Show password' : 'Hide password'"
                  >
                    <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                  @if (form.controls.password.hasError('required')) {
                    <mat-error>Password is required.</mat-error>
                  } @else if (form.controls.password.hasError('minlength')) {
                    <mat-error>Minimum 6 characters.</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Confirm Password</mat-label>
                  <input matInput [type]="hideConfirm() ? 'password' : 'text'" formControlName="confirmPassword" />
                  <button
                    mat-icon-button
                    matSuffix
                    type="button"
                    (click)="hideConfirm.set(!hideConfirm())"
                    [matTooltip]="hideConfirm() ? 'Show password' : 'Hide password'"
                  >
                    <mat-icon>{{ hideConfirm() ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                </mat-form-field>
              </div>

              @if (form.hasError('passwordMismatch') && form.controls.confirmPassword.touched) {
                <div class="field-error">Passwords do not match.</div>
              }

              <button
                mat-flat-button
                color="primary"
                type="submit"
                [disabled]="form.invalid || loading()"
                class="submit-btn"
                matTooltip="Provision workspace and create admin user"
                matTooltipPosition="above"
              >
                @if (loading()) {
                  <mat-spinner diameter="20" class="btn-spinner"></mat-spinner>
                } @else {
                  <span class="btn-content">
                    <mat-icon class="btn-icon">rocket_launch</mat-icon>
                    <span>Create Workspace</span>
                  </span>
                }
              </button>
            </form>
          </mat-card-content>

          <mat-card-actions align="end" class="auth-footer">
            <span class="footer-text">Already registered?</span>
            <a
              mat-stroked-button
              color="primary"
              routerLink="/login"
              matTooltip="Sign in to your existing workspace"
            >
              <mat-icon>login</mat-icon>
              Sign In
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
      max-width: 1040px;
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      gap: 36px;
      align-items: center;
    }
    @media (max-width: 840px) {
      .auth-container {
        grid-template-columns: 1fr;
        max-width: 540px;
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
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 560px) {
      .two-col {
        grid-template-columns: 1fr;
        gap: 4px;
      }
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
    .field-error {
      color: #b91c1c;
      font-size: 12px;
      margin: -4px 0 6px 4px;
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
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly countries = COUNTRIES;
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly hidePassword = signal(true);
  readonly hideConfirm = signal(true);

  readonly form = this.fb.nonNullable.group(
    {
      companyName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
      countryCode: ['IN', [Validators.required]],
      defaultCurrency: ['INR', [Validators.required]],
      firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  // Synchronize tenant currency based on selected country
  onCountryChange(code: string): void {
    const match = this.countries.find((c) => c.code === code);
    if (match) {
      this.form.patchValue({ defaultCurrency: match.currency });
    }
  }

  // Register company workspace and navigate to dashboard on completion
  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    const { companyName, countryCode, defaultCurrency, firstName, lastName, email, password } = this.form.getRawValue();
    this.auth.registerTenant({ companyName, countryCode, defaultCurrency, firstName, lastName, email, password }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          AlertService.toast('Workspace created successfully! Welcome to FinLedger.');
          this.router.navigate(['/dashboard']);
        } else {
          const failure = res.failures[0] ?? 'Registration failed.';
          this.errorMessage.set(failure);
          AlertService.alert('Registration Failed', failure, 'error');
          this.loading.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        const message = extractApiError(err, 'Registration failed.');
        this.errorMessage.set(message);
        AlertService.alert('Registration Error', message, 'error');
        this.loading.set(false);
      },
    });
  }
}
