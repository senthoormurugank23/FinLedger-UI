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
import { AuthService } from '../../../core/services/auth.service';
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
  ],
  template: `
    <div class="auth-wrapper">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-icon mat-card-avatar color="primary">account_balance_wallet</mat-icon>
          <mat-card-title>Sign in to FinLedger</mat-card-title>
          <mat-card-subtitle>Multi-Tenant Expense &amp; Approval Platform</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          @if (errorMessage()) {
            <div class="error-banner">{{ errorMessage() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
            <mat-form-field appearance="outline">
              <mat-label>Work Email</mat-label>
              <input matInput type="email" formControlName="email" placeholder="you@company.com" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" />
              <button mat-icon-button matSuffix type="button" (click)="hidePassword.set(!hidePassword())">
                <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </mat-form-field>

            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()" class="submit-btn">
              @if (loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                Sign In
              }
            </button>
          </form>
        </mat-card-content>

        <mat-card-actions align="end">
          <span class="footer-text">New organization?</span>
          <a mat-button color="primary" routerLink="/register">Create Company Workspace</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-wrapper { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; background: linear-gradient(135deg, #e0f2fe 0%, #f8fafc 100%); }
    .auth-card { width: 100%; max-width: 420px; padding: 12px; }
    .auth-form { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
    .submit-btn { height: 44px; font-size: 15px; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 10px 12px; border-radius: 6px; margin-top: 12px; font-size: 13px; }
    .footer-text { font-size: 13px; color: #64748b; margin-right: 4px; }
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
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  // Submit login form and navigate to dashboard on success
  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage.set(res.failures[0] ?? 'Invalid email or password.');
          this.loading.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage.set(extractApiError(err, 'Invalid email or password.'));
        this.loading.set(false);
      },
    });
  }
}
