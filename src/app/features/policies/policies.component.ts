import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { ApprovalPolicyDto } from '../../core/models/expense.models';
import { StatusType } from '../../core/models/user.models';
import { AuthService } from '../../core/services/auth.service';
import { PolicyService } from '../../core/services/policy.service';
import { AlertService } from '../../core/services/alert.service';
import { PolicyDialogComponent } from './policy-dialog.component';

@Component({
  selector: 'app-policies',
  standalone: true,
  imports: [
    CurrencyPipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatDialogModule,
    MatSnackBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h2>Approval Policies</h2>
        <p class="page-sub">Define approval thresholds and dual-tier Finance escalation rules</p>
      </div>
      @if (canEdit) {
        <button
          mat-flat-button
          color="primary"
          (click)="openDialog(null)"
          class="add-btn"
          matTooltip="Create a new workspace approval policy"
          matTooltipPosition="above"
        >
          <mat-icon>add</mat-icon>
          Add Policy
        </button>
      }
    </div>

    <!-- Desktop Table View -->
    <div class="desktop-table">
      <mat-card class="table-card">
        <table mat-table [dataSource]="policies()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Policy Name</th>
            <td mat-cell *matCellDef="let p">
              <div class="policy-name-row">
                <div class="policy-icon-box">
                  <mat-icon>gavel</mat-icon>
                </div>
                <strong>{{ p.name }}</strong>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="managerLimit">
            <th mat-header-cell *matHeaderCellDef>Manager Sign-off Limit</th>
            <td mat-cell *matCellDef="let p">
              <span class="limit-badge">{{ p.managerApprovalLimit | currency: currency() }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="maxAmount">
            <th mat-header-cell *matHeaderCellDef>Max Allowed Expense</th>
            <td mat-cell *matCellDef="let p" class="max-cell">{{ p.maxExpenseAmount | currency: currency() }}</td>
          </ng-container>

          <ng-container matColumnDef="twoStep">
            <th mat-header-cell *matHeaderCellDef>Finance Escalation</th>
            <td mat-cell *matCellDef="let p">
              @if (p.requireFinanceAboveLimit) {
                <span class="escalate-pill">Required above manager limit</span>
              } @else {
                <span class="single-step-pill">Manager sign-off only</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let p">
              <mat-slide-toggle
                [checked]="p.statusType === StatusType.Active"
                [disabled]="!canEdit"
                (change)="toggle(p)"
                [matTooltip]="p.statusType === StatusType.Active ? 'Click to deactivate policy' : 'Click to activate policy'"
                matTooltipPosition="above"
                color="primary"
              >
                <span class="status-label">{{ p.statusType === StatusType.Active ? 'Active' : 'Inactive' }}</span>
              </mat-slide-toggle>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p" class="actions-cell">
              @if (canEdit) {
                <button
                  mat-icon-button
                  (click)="openDialog(p)"
                  matTooltip="Edit policy limits"
                  matTooltipPosition="above"
                  class="edit-btn"
                >
                  <mat-icon>edit</mat-icon>
                </button>
              }
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns;"></tr>
        </table>
      </mat-card>
    </div>

    <!-- Mobile Cards View -->
    <div class="mobile-cards">
      @for (p of policies(); track p.id) {
        <mat-card class="item-card">
          <div class="card-row">
            <div>
              <div class="item-title">{{ p.name }}</div>
              <div class="item-sub">
                Manager: <strong>{{ p.managerApprovalLimit | currency: currency() }}</strong> · Max: <strong>{{ p.maxExpenseAmount | currency: currency() }}</strong>
              </div>
              <div class="item-esc">
                {{ p.requireFinanceAboveLimit ? 'Dual-tier Finance escalation enabled' : 'Manager single-tier approval' }}
              </div>
            </div>
            <div class="card-actions">
              @if (canEdit) {
                <button mat-icon-button (click)="openDialog(p)" matTooltip="Edit"><mat-icon>edit</mat-icon></button>
                <mat-slide-toggle
                  [checked]="p.statusType === StatusType.Active"
                  (change)="toggle(p)"
                  color="primary"
                  matTooltip="Toggle policy status"
                ></mat-slide-toggle>
              }
            </div>
          </div>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
      gap: 12px;
      flex-wrap: wrap;
    }
    h2 {
      margin: 0;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.5px;
    }
    .page-sub {
      margin: 4px 0 0;
      font-size: 14px;
      color: #64748b;
    }
    .add-btn {
      height: 42px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .table-card {
      border-radius: 16px !important;
      overflow: hidden;
      padding: 0;
    }
    .full-width {
      width: 100%;
    }
    .actions-cell {
      text-align: right;
    }
    .edit-btn {
      color: #7c3aed;
    }
    .policy-name-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .policy-icon-box {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: #ede9fe;
      color: #7c3aed;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .policy-icon-box mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .limit-badge {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 6px;
      font-size: 13px;
    }
    .max-cell {
      font-weight: 700;
      color: #0f172a;
    }
    .escalate-pill {
      background: #fef3c7;
      color: #92400e;
      font-weight: 600;
      font-size: 12px;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid #fde68a;
    }
    .single-step-pill {
      background: #f1f5f9;
      color: #64748b;
      font-size: 12px;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .status-label {
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      margin-left: 4px;
    }
    .mobile-cards {
      display: none;
      flex-direction: column;
      gap: 12px;
    }
    .item-card {
      padding: 16px;
      border-radius: 14px !important;
    }
    .card-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .item-title {
      font-weight: 700;
      color: #1e293b;
    }
    .item-sub {
      font-size: 13px;
      color: #475569;
      margin-top: 4px;
    }
    .item-esc {
      font-size: 12px;
      color: #7c3aed;
      margin-top: 4px;
      font-weight: 500;
    }
    .card-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    @media (max-width: 768px) {
      .desktop-table {
        display: none;
      }
      .mobile-cards {
        display: flex;
      }
    }
  `],
})
export class PoliciesComponent implements OnInit {
  private readonly policyService = inject(PolicyService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  readonly StatusType = StatusType;
  readonly columns = ['name', 'managerLimit', 'maxAmount', 'twoStep', 'status', 'actions'];
  readonly policies = signal<ApprovalPolicyDto[]>([]);
  readonly canEdit = this.auth.hasControl('POLICIES', 'EDIT');
  readonly currency = this.auth.currency;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.policyService.getAll().subscribe((res) => res.value && this.policies.set(res.value));
  }

  openDialog(existing: ApprovalPolicyDto | null): void {
    const ref = this.dialog.open<PolicyDialogComponent, ApprovalPolicyDto | null, ApprovalPolicyDto>(PolicyDialogComponent, {
      data: existing,
      width: '480px',
      maxWidth: '95vw',
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
        AlertService.toast(`Policy "${saved.name}" saved!`);
      }
    });
  }

  // Toggle policy active or inactive state
  toggle(p: ApprovalPolicyDto): void {
    const nextStatus = p.statusType === StatusType.Active ? StatusType.Inactive : StatusType.Active;
    this.policyService.toggleStatus(p.id).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          p.statusType = nextStatus;
          AlertService.toast(`Policy "${p.name}" marked ${nextStatus === StatusType.Active ? 'Active' : 'Inactive'}.`);
        } else {
          AlertService.alert('Update Failed', res.failures[0] ?? 'Toggle failed.', 'error');
        }
      },
      error: (err: HttpErrorResponse) => AlertService.alert('Error', extractApiError(err, 'Toggle failed.'), 'error'),
    });
  }
}
