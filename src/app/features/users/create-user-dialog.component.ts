import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { RoleDto, UserDto } from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';
import { AlertService } from '../../core/services/alert.service';
import { passwordMatchValidator } from '../../core/validators/password-match.validator';

@Component({
  selector: 'app-create-user-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>person_add</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">Add Team Member</h2>
        <span class="dialog-sub">Create user account and assign workspace role</span>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      @if (error()) {
        <div class="error-banner">
          <mat-icon class="err-icon">error_outline</mat-icon>
          <span>{{ error() }}</span>
        </div>
      }
      <form [formGroup]="form" class="dialog-form">
        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>First Name</mat-label>
            <input matInput formControlName="firstName" placeholder="John" />
            <mat-icon matPrefix class="form-prefix-icon">badge</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Last Name</mat-label>
            <input matInput formControlName="lastName" placeholder="Doe" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Work Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="john@company.com" />
          <mat-icon matPrefix class="form-prefix-icon">email</mat-icon>
        </mat-form-field>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Password (min 6 chars)</mat-label>
            <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" />
            <button
              mat-icon-button
              matSuffix
              type="button"
              (click)="hidePassword.set(!hidePassword())"
              [matTooltip]="hidePassword() ? 'Show password' : 'Hide password'"
            >
              <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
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

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Workspace Role</mat-label>
          <mat-select formControlName="roleId">
            @for (role of roles; track role.id) {
              <mat-option [value]="role.id">{{ role.name }}</mat-option>
            }
          </mat-select>
          <mat-icon matPrefix class="form-prefix-icon">admin_panel_settings</mat-icon>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close matTooltip="Cancel user creation">Cancel</button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="form.invalid || saving()"
        (click)="save()"
        matTooltip="Create member account"
        matTooltipPosition="above"
      >
        <mat-icon>check</mat-icon>
        Create User
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 24px 10px;
    }
    .header-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #ede9fe;
      color: #7c3aed;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .dialog-title {
      margin: 0 !important;
      padding: 0 !important;
      font-size: 19px !important;
      font-weight: 800 !important;
      color: #0f172a;
    }
    .dialog-sub {
      font-size: 13px;
      color: #64748b;
    }
    .dialog-content {
      padding: 10px 24px !important;
    }
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 6px;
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
    .form-prefix-icon {
      color: #7c3aed;
      margin-right: 6px;
    }
    .dialog-actions {
      padding: 16px 24px !important;
      gap: 8px;
      border-top: 1px solid #f1f5f9;
    }
    .error-banner {
      background: #fee2e2;
      color: #b91c1c;
      padding: 10px 12px;
      border-radius: 8px;
      margin-bottom: 12px;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .err-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .field-error {
      color: #b91c1c;
      font-size: 12px;
      margin: -4px 0 6px 4px;
    }
  `],
})
export class CreateUserDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly dialogRef = inject(MatDialogRef<CreateUserDialogComponent, UserDto>);
  readonly roles = inject<RoleDto[]>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly error = signal('');
  readonly hidePassword = signal(true);
  readonly hideConfirm = signal(true);

  readonly form = this.fb.nonNullable.group(
    {
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      roleId: [this.roles[0]?.id ?? 0, [Validators.required, Validators.min(1)]],
    },
    { validators: passwordMatchValidator }
  );

  // Validate form and register team member within the tenant
  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    const { firstName, lastName, email, password, roleId } = this.form.getRawValue();
    this.userService.createUser({ firstName, lastName, email, password, roleId }).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.dialogRef.close(res.value);
        } else {
          const failure = res.failures[0] ?? 'Creation failed.';
          this.error.set(failure);
          AlertService.alert('User Creation Failed', failure, 'error');
          this.saving.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        const message = extractApiError(err, 'Creation failed.');
        this.error.set(message);
        AlertService.alert('User Creation Error', message, 'error');
        this.saving.set(false);
      },
    });
  }
}
