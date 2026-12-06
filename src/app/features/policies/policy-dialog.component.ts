import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { ApprovalPolicyDto } from '../../core/models/expense.models';
import { AuthService } from '../../core/services/auth.service';
import { PolicyService } from '../../core/services/policy.service';
import { AlertService } from '../../core/services/alert.service';

@Component({
  selector: 'app-policy-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>{{ existing ? 'rule' : 'add_moderator' }}</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ existing ? 'Edit Approval Policy' : 'New Approval Policy' }}</h2>
        <span class="dialog-sub">Configure spending limits and approval hierarchy</span>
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
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Policy Name</mat-label>
          <input matInput formControlName="name" placeholder="Standard Corporate Policy" maxlength="120" />
          <mat-icon matPrefix class="form-prefix-icon">description</mat-icon>
          @if (form.controls.name.hasError('required')) {
            <mat-error>Policy name is required.</mat-error>
          } @else if (form.controls.name.hasError('minlength')) {
            <mat-error>At least 2 characters.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Manager Approval Threshold ({{ currency() }})</mat-label>
          <input matInput type="number" formControlName="managerApprovalLimit" min="1" step="1" />
          <mat-icon matPrefix class="form-prefix-icon">supervisor_account</mat-icon>
          <mat-hint>Expenses above this amount require Finance approval</mat-hint>
          @if (form.controls.managerApprovalLimit.hasError('required') || form.controls.managerApprovalLimit.hasError('min')) {
            <mat-error>Threshold must be at least 1.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Maximum Expense Ceiling ({{ currency() }})</mat-label>
          <input matInput type="number" formControlName="maxExpenseAmount" min="1" step="1" />
          <mat-icon matPrefix class="form-prefix-icon">block</mat-icon>
          <mat-hint>Expenses exceeding this ceiling cannot be submitted</mat-hint>
          @if (form.controls.maxExpenseAmount.hasError('required') || form.controls.maxExpenseAmount.hasError('min')) {
            <mat-error>Ceiling must be at least 1.</mat-error>
          }
        </mat-form-field>

        <div class="checkbox-row">
          <mat-checkbox formControlName="requireFinanceAboveLimit" color="primary">
            Require Finance Director sign-off above Manager limit
          </mat-checkbox>
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close matTooltip="Discard changes">Cancel</button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="form.invalid || saving()"
        (click)="save()"
        matTooltip="Save policy configuration"
        matTooltipPosition="above"
      >
        <mat-icon>save</mat-icon>
        Save Policy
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
      gap: 12px;
      padding-top: 8px;
      min-width: 320px;
    }
    .full-width {
      width: 100%;
    }
    .form-prefix-icon {
      color: #7c3aed;
      margin-right: 6px;
    }
    .checkbox-row {
      padding: 6px 0;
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
  `],
})
export class PolicyDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(PolicyService);
  private readonly auth = inject(AuthService);
  private readonly dialogRef = inject(MatDialogRef<PolicyDialogComponent, ApprovalPolicyDto>);
  readonly existing = inject<ApprovalPolicyDto | null>(MAT_DIALOG_DATA);

  readonly currency = this.auth.currency;
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    name: [this.existing?.name ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    managerApprovalLimit: [this.existing?.managerApprovalLimit ?? 10000, [Validators.required, Validators.min(1)]],
    requireFinanceAboveLimit: [this.existing?.requireFinanceAboveLimit ?? true],
    maxExpenseAmount: [this.existing?.maxExpenseAmount ?? 200000, [Validators.required, Validators.min(1)]],
  });

  // Save new policy or update active workspace policy limits
  save(): void {
    if (this.form.invalid) return;
    const payload = this.form.getRawValue();
    if (payload.managerApprovalLimit > payload.maxExpenseAmount) {
      this.error.set('Manager Approval Threshold cannot exceed Maximum Expense Ceiling.');
      return;
    }
    this.saving.set(true);
    this.error.set('');

    const req$ = this.existing ? this.service.update(this.existing.id, payload) : this.service.create(payload);

    req$.subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.dialogRef.close(res.value);
        } else {
          const failure = res.failures[0] ?? 'Save failed.';
          this.error.set(failure);
          AlertService.alert('Policy Save Failed', failure, 'error');
          this.saving.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        const message = extractApiError(err, 'Save failed.');
        this.error.set(message);
        AlertService.alert('Policy Error', message, 'error');
        this.saving.set(false);
      },
    });
  }
}
