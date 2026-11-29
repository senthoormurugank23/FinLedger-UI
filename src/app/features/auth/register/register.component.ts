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
import { extractApiError } from '../../../core/models/api-result.model';
import { AuthService } from '../../../core/services/auth.service';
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
  ],
  template: `
    <div class="auth-wrapper">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-icon mat-card-avatar color="primary">business</mat-icon>
          <mat-card-title>Create Company Workspace</mat-card-title>
          <mat-card-subtitle>Set up your multi-tenant FinLedger account</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          @if (errorMessage()) {
            <div class="error-banner">{{ errorMessage() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
            <mat-form-field appearance="outline">
              <mat-label>Company Name</mat-label>
              <input matInput formControlName="companyName" placeholder="Acme Corp" />
            </mat-form-field>

            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>Country</mat-label>
                <mat-select formControlName="countryCode" (selectionChange)="onCountryChange($event.value)">
                  @for (c of countries; track c.code) {
                    <mat-option [value]="c.code">{{ c.name }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Currency</mat-label>
                <input matInput formControlName="defaultCurrency" readonly />
              </mat-form-field>
            </div>

            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>First Name</mat-label>
                <input matInput formControlName="firstName" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Last Name</mat-label>
                <input matInput formControlName="lastName" />
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline">
              <mat-label>Admin Email</mat-label>
              <input matInput type="email" formControlName="email" placeholder="admin@company.com" />
            </mat-form-field>

            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>Password (min 6 chars)</mat-label>
                <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" />
                <button mat-icon-button matSuffix type="button" (click)="hidePassword.set(!hidePassword())">
                  <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Confirm Password</mat-label>
                <input matInput [type]="hideConfirm() ? 'password' : 'text'" formControlName="confirmPassword" />
                <button mat-icon-button matSuffix type="button" (click)="hideConfirm.set(!hideConfirm())">
                  <mat-icon>{{ hideConfirm() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
              </mat-form-field>
            </div>
            @if (form.hasError('passwordMismatch') && form.controls.confirmPassword.touched) {
              <div class="field-error">Passwords do not match.</div>
            }

            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()" class="submit-btn">
              @if (loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                Create Workspace
              }
            </button>
          </form>
        </mat-card-content>

        <mat-card-actions align="end">
          <span class="footer-text">Already registered?</span>
          <a mat-button color="primary" routerLink="/login">Sign In</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-wrapper { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; background: linear-gradient(135deg, #e0f2fe 0%, #f8fafc 100%); }
    .auth-card { width: 100%; max-width: 520px; padding: 12px; }
    .auth-form { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 600px) { .two-col { grid-template-columns: 1fr; } }
    .submit-btn { height: 44px; font-size: 15px; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 10px 12px; border-radius: 6px; margin-top: 12px; font-size: 13px; }
    .field-error { color: #b91c1c; font-size: 12px; margin: -6px 0 4px 4px; }
    .footer-text { font-size: 13px; color: #64748b; margin-right: 4px; }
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
      companyName: ['', [Validators.required]],
      countryCode: ['IN', [Validators.required]],
      defaultCurrency: ['INR', [Validators.required]],
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  // Update default currency automatically when country changes
  onCountryChange(code: string): void {
    const match = this.countries.find((c) => c.code === code);
    if (match) {
      this.form.patchValue({ defaultCurrency: match.currency });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    const { companyName, countryCode, defaultCurrency, firstName, lastName, email, password } = this.form.getRawValue();
    this.auth.registerTenant({ companyName, countryCode, defaultCurrency, firstName, lastName, email, password }).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage.set(res.failures[0] ?? 'Registration failed.');
          this.loading.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage.set(extractApiError(err, 'Registration failed.'));
        this.loading.set(false);
      },
    });
  }
}
