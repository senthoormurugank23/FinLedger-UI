import { Component, computed, inject, signal } from '@angular/core';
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
import {
  ApproverOptionDto,
  DepartmentDto,
  RoleDto,
  RoleType,
  UserDto,
} from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';
import { AlertService } from '../../core/services/alert.service';
import { passwordMatchValidator } from '../../core/validators/password-match.validator';

export interface UserDialogData {
  mode: 'create' | 'edit';
  user?: UserDto;
  roles: RoleDto[];
  approvers: ApproverOptionDto[];
  departments: DepartmentDto[];
}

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
        <mat-icon>{{ isEdit ? 'manage_accounts' : 'person_add' }}</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">
          {{ isEdit ? 'Edit Team Member' : 'Add Team Member' }}
        </h2>
        <span class="dialog-sub">
          {{ isEdit ? 'Update role, department, and reporting hierarchy' : 'Create user account and assign reporting line' }}
        </span>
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
            <input matInput formControlName="firstName" placeholder="John" maxlength="100" />
            <mat-icon matPrefix class="form-prefix-icon">badge</mat-icon>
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
          <mat-label>Work Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="john@company.com" maxlength="200" />
          <mat-icon matPrefix class="form-prefix-icon">email</mat-icon>
          @if (form.controls.email.hasError('required')) {
            <mat-error>Work email is required.</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>Enter a valid email address.</mat-error>
          }
        </mat-form-field>

        @if (!isEdit) {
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
        }

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Workspace Role</mat-label>
            <mat-select formControlName="roleId" (selectionChange)="onRoleChanged()">
              @for (role of data.roles; track role.id) {
                <mat-option [value]="role.id">{{ role.name }}</mat-option>
              }
            </mat-select>
            <mat-icon matPrefix class="form-prefix-icon">admin_panel_settings</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Department</mat-label>
            <mat-select formControlName="departmentId">
              <mat-option [value]="null">No Department</mat-option>
              @for (dept of activeDepartments(); track dept.id) {
                <mat-option [value]="dept.id">{{ dept.name }}</mat-option>
              }
            </mat-select>
            <mat-icon matPrefix class="form-prefix-icon">apartment</mat-icon>
          </mat-form-field>
        </div>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Job Title (Optional)</mat-label>
            <input matInput formControlName="jobTitle" placeholder="Senior Engineer" maxlength="100" />
            <mat-icon matPrefix class="form-prefix-icon">work_outline</mat-icon>
            @if (form.controls.jobTitle.hasError('maxlength')) {
              <mat-error>Max 100 characters.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Employee Code (Optional)</mat-label>
            <input matInput formControlName="employeeCode" placeholder="EMP-042" maxlength="50" />
            <mat-icon matPrefix class="form-prefix-icon">tag</mat-icon>
            @if (form.controls.employeeCode.hasError('pattern')) {
              <mat-error>Letters, numbers, - and _ only.</mat-error>
            } @else if (form.controls.employeeCode.hasError('maxlength')) {
              <mat-error>Max 50 characters.</mat-error>
            }
          </mat-form-field>
        </div>

        @if (showHierarchySection()) {
          <div class="hierarchy-box">
            <div class="hierarchy-title">
              <mat-icon>account_tree</mat-icon>
              <span>Reporting &amp; Approval Hierarchy</span>
            </div>

            @if (selectedRoleType() === RoleType.Employee || selectedRoleType() === RoleType.Manager) {
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>
                  {{ selectedRoleType() === RoleType.Employee ? 'Reporting Manager' : 'Reports To (Skip-Level Manager)' }}
                </mat-label>
                <mat-select formControlName="managerId">
                  <mat-option [value]="null">Unassigned</mat-option>
                  @for (mgr of managerOptions(); track mgr.id) {
                    <mat-option [value]="mgr.id">
                      {{ mgr.fullName }} ({{ mgr.roleName }}{{ mgr.departmentName ? ' · ' + mgr.departmentName : '' }})
                    </mat-option>
                  }
                </mat-select>
                <mat-icon matPrefix class="form-prefix-icon">supervisor_account</mat-icon>
              </mat-form-field>
            }

            @if (selectedRoleType() === RoleType.Manager || selectedRoleType() === RoleType.Employee) {
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>
                  {{ selectedRoleType() === RoleType.Manager ? 'Assigned Finance Reviewer' : 'Finance Reviewer Override (Optional)' }}
                </mat-label>
                <mat-select formControlName="financeReviewerId">
                  <mat-option [value]="null">
                    {{ selectedRoleType() === RoleType.Manager ? 'Unassigned (Workspace Finance Pool)' : 'Inherit from Manager / Department' }}
                  </mat-option>
                  @for (fin of financeOptions(); track fin.id) {
                    <mat-option [value]="fin.id">
                      {{ fin.fullName }} ({{ fin.roleName }})
                    </mat-option>
                  }
                </mat-select>
                <mat-icon matPrefix class="form-prefix-icon">account_balance</mat-icon>
              </mat-form-field>
            }
          </div>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close>Cancel</button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="form.invalid || saving()"
        (click)="save()"
      >
        <mat-icon>check</mat-icon>
        {{ isEdit ? 'Save Changes' : 'Create User' }}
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
      max-height: 70vh;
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
    .hierarchy-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 14px 4px;
      margin-top: 4px;
    }
    .hierarchy-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 700;
      color: #334155;
      margin-bottom: 12px;
    }
    .hierarchy-title mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #7c3aed;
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
  readonly data = inject<UserDialogData>(MAT_DIALOG_DATA);

  readonly RoleType = RoleType;
  readonly isEdit = this.data.mode === 'edit' && !!this.data.user;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly hidePassword = signal(true);
  readonly hideConfirm = signal(true);

  readonly activeDepartments = computed(() =>
    this.data.departments.filter((d) => d.statusType === 1)
  );

  readonly managerOptions = computed(() =>
    this.data.approvers.filter(
      (a) =>
        a.id !== this.data.user?.id &&
        (a.roleType === RoleType.Manager || a.roleType === RoleType.TenantAdmin)
    )
  );

  readonly financeOptions = computed(() =>
    this.data.approvers.filter(
      (a) =>
        a.id !== this.data.user?.id &&
        (a.roleType === RoleType.Finance || a.roleType === RoleType.TenantAdmin)
    )
  );

  readonly form = this.fb.group(
    {
      firstName: [this.data.user?.firstName ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      lastName: [this.data.user?.lastName ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: [
        { value: this.data.user?.email ?? '', disabled: this.isEdit },
        [Validators.required, Validators.email, Validators.maxLength(200)],
      ],
      password: [
        '',
        this.isEdit ? [] : [Validators.required, Validators.minLength(6), Validators.maxLength(100)],
      ],
      confirmPassword: ['', this.isEdit ? [] : [Validators.required]],
      roleId: [
        this.data.user?.roleId ?? this.data.roles[0]?.id ?? 0,
        [Validators.required, Validators.min(1)],
      ],
      departmentId: [this.data.user?.departmentId ?? null],
      jobTitle: [this.data.user?.jobTitle ?? '', [Validators.maxLength(100)]],
      employeeCode: [this.data.user?.employeeCode ?? '', [Validators.maxLength(50), Validators.pattern(/^[A-Za-z0-9_-]*$/)]],
      managerId: [this.data.user?.managerId ?? null],
      financeReviewerId: [this.data.user?.financeReviewerId ?? null],
    },
    { validators: this.isEdit ? null : passwordMatchValidator }
  );

  readonly selectedRoleId = signal<number>(
    this.data.user?.roleId ?? this.data.roles[0]?.id ?? 0
  );

  readonly selectedRoleType = computed<RoleType>(() => {
    const id = this.selectedRoleId();
    return this.data.roles.find((r) => r.id === id)?.roleType ?? RoleType.Employee;
  });

  readonly showHierarchySection = computed(
    () =>
      this.selectedRoleType() === RoleType.Employee ||
      this.selectedRoleType() === RoleType.Manager
  );

  onRoleChanged(): void {
    this.selectedRoleId.set(this.form.controls.roleId.value ?? 0);
    if (this.selectedRoleType() === RoleType.TenantAdmin || this.selectedRoleType() === RoleType.Finance) {
      this.form.patchValue({ managerId: null, financeReviewerId: null });
    }
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();

    if (this.isEdit && this.data.user) {
      this.userService
        .updateUser(this.data.user.id, {
          firstName: raw.firstName ?? '',
          lastName: raw.lastName ?? '',
          roleId: raw.roleId ?? 0,
          departmentId: raw.departmentId ?? null,
          managerId: raw.managerId ?? null,
          financeReviewerId: raw.financeReviewerId ?? null,
          jobTitle: raw.jobTitle || null,
          employeeCode: raw.employeeCode || null,
        })
        .subscribe({
          next: (res) => {
            if (res.isSuccess && res.value) {
              this.dialogRef.close(res.value);
            } else {
              const failure = res.failures[0] ?? 'Update failed.';
              this.error.set(failure);
              this.saving.set(false);
            }
          },
          error: (err: HttpErrorResponse) => {
            const message = extractApiError(err, 'Update failed.');
            this.error.set(message);
            this.saving.set(false);
          },
        });
      return;
    }

    this.userService
      .createUser({
        firstName: raw.firstName ?? '',
        lastName: raw.lastName ?? '',
        email: raw.email ?? '',
        password: raw.password ?? '',
        roleId: raw.roleId ?? 0,
        departmentId: raw.departmentId ?? null,
        managerId: raw.managerId ?? null,
        financeReviewerId: raw.financeReviewerId ?? null,
        jobTitle: raw.jobTitle || null,
        employeeCode: raw.employeeCode || null,
      })
      .subscribe({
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
