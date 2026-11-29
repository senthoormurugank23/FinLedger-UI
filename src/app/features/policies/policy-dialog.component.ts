import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { extractApiError } from '../../core/models/api-result.model';
import { ApprovalPolicyDto } from '../../core/models/expense.models';
import { AuthService } from '../../core/services/auth.service';
import { PolicyService } from '../../core/services/policy.service';

@Component({
  selector: 'app-policy-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatCheckboxModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ existing ? 'Edit Approval Policy' : 'New Approval Policy' }}</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Policy Name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Manager Limit ({{ currency() }})</mat-label>
          <input matInput type="number" formControlName="managerApprovalLimit" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Max Expense Limit ({{ currency() }})</mat-label>
          <input matInput type="number" formControlName="maxExpenseAmount" />
        </mat-form-field>

        <mat-checkbox formControlName="requireFinanceAboveLimit">
          Require Finance approval above Manager limit
        </mat-checkbox>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving()" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; min-width: 280px; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px; font-size: 13px; }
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
    name: [this.existing?.name ?? '', [Validators.required]],
    managerApprovalLimit: [this.existing?.managerApprovalLimit ?? 10000, [Validators.required, Validators.min(1)]],
    requireFinanceAboveLimit: [this.existing?.requireFinanceAboveLimit ?? true],
    maxExpenseAmount: [this.existing?.maxExpenseAmount ?? 200000, [Validators.required, Validators.min(1)]],
  });

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    const payload = this.form.getRawValue();
    const req$ = this.existing ? this.service.update(this.existing.id, payload) : this.service.create(payload);

    req$.subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.dialogRef.close(res.value);
        } else {
          this.error.set(res.failures[0] ?? 'Save failed.');
          this.saving.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(extractApiError(err, 'Save failed.'));
        this.saving.set(false);
      },
    });
  }
}
