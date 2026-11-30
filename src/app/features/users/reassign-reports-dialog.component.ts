import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { extractApiError } from '../../core/models/api-result.model';
import { ApproverOptionDto, RoleType, UserDto } from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';

export interface ReassignReportsDialogData {
  sourceUser: UserDto;
  approvers: ApproverOptionDto[];
  assignmentType: 'Manager' | 'Finance';
}

@Component({
  selector: 'app-reassign-reports-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>swap_horiz</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">
          Reassign {{ data.assignmentType === 'Manager' ? 'Direct Reports' : 'Managed Managers' }}
        </h2>
        <span class="dialog-sub">
          Transfer reporting line from {{ data.sourceUser.firstName }} {{ data.sourceUser.lastName }}
        </span>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }
      <p class="info-text">
        @if (data.assignmentType === 'Manager') {
          All {{ data.sourceUser.directReportsCount }} active direct report(s) and their pending manager approvals will transfer immediately to the selected replacement manager.
        } @else {
          All {{ data.sourceUser.financeManagedCount }} user(s)/manager(s) mapped to this Finance reviewer will transfer immediately.
        }
      </p>
      <form [formGroup]="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>New {{ data.assignmentType }}</mat-label>
          <mat-select formControlName="targetUserId">
            @for (opt of targetOptions(); track opt.id) {
              <mat-option [value]="opt.id">{{ opt.fullName }} ({{ opt.roleName }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving()" (click)="submit()">
        <mat-icon>check</mat-icon>
        Reassign Now
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header { display: flex; align-items: center; gap: 12px; padding: 20px 24px 10px; }
    .header-icon-box { width: 44px; height: 44px; border-radius: 12px; background: #fef3c7; color: #d97706; display: flex; align-items: center; justify-content: center; }
    .dialog-title { margin: 0 !important; padding: 0 !important; font-size: 18px !important; font-weight: 800 !important; }
    .dialog-sub { font-size: 13px; color: #64748b; }
    .dialog-content { padding: 10px 24px !important; }
    .info-text { font-size: 13px; color: #475569; margin: 0 0 14px; line-height: 1.5; }
    .full-width { width: 100%; }
    .dialog-actions { padding: 14px 24px !important; gap: 8px; border-top: 1px solid #f1f5f9; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 10px 12px; border-radius: 8px; margin-bottom: 12px; font-size: 13px; }
  `],
})
export class ReassignReportsDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly dialogRef = inject(MatDialogRef<ReassignReportsDialogComponent, number>);
  readonly data = inject<ReassignReportsDialogData>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly error = signal('');

  readonly targetOptions = computed(() =>
    this.data.approvers.filter((a) => {
      if (a.id === this.data.sourceUser.id) return false;
      if (this.data.assignmentType === 'Finance') {
        return a.roleType === RoleType.Finance || a.roleType === RoleType.TenantAdmin;
      }
      return a.roleType === RoleType.Manager || a.roleType === RoleType.TenantAdmin;
    })
  );

  readonly form = this.fb.nonNullable.group({
    targetUserId: [0, [Validators.required, Validators.min(1)]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    this.userService
      .reassignReports(this.data.sourceUser.id, {
        targetUserId: this.form.controls.targetUserId.value,
        assignmentType: this.data.assignmentType,
      })
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            this.dialogRef.close(res.value ?? 0);
          } else {
            this.error.set(res.failures[0] ?? 'Reassignment failed.');
            this.saving.set(false);
          }
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(extractApiError(err, 'Reassignment failed.'));
          this.saving.set(false);
        },
      });
  }
}
