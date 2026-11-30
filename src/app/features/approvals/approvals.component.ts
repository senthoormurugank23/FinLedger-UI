import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { ApprovalQueueItemDto } from '../../core/models/approval.models';
import { ExpenseStatus } from '../../core/models/expense.models';
import { ApprovalService } from '../../core/services/approval.service';
import { AuthService } from '../../core/services/auth.service';
import { ExpenseService } from '../../core/services/expense.service';
import { AlertService } from '../../core/services/alert.service';
import {
  AuditTimelineDialogComponent,
  AuditTimelineDialogData,
} from '../shared/audit-timeline-dialog.component';
import {
  DecisionDialogComponent,
  DecisionDialogData,
} from '../shared/decision-dialog.component';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatSnackBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h2>Approvals Queue</h2>
        <p class="page-sub">
          Review, approve, reject, or reimburse pending team expenses
        </p>
      </div>
    </div>

    @if (items().length === 0) {
      <mat-card class="empty-card">
        <div class="empty-circle">
          <mat-icon>task_alt</mat-icon>
        </div>
        <h3>All Clear!</h3>
        <p>There are no pending expenses waiting in your queue.</p>
      </mat-card>
    } @else {
      <!-- Desktop Table View -->
      <div class="desktop-table">
        <mat-card class="table-card">
          <table mat-table [dataSource]="items()" class="full-width">
            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef>Submitted By</th>
              <td mat-cell *matCellDef="let e">
                <div class="item-title">{{ e.submittedByName }}</div>
                <div class="item-sub">{{ e.submittedByEmail }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="expense">
              <th mat-header-cell *matHeaderCellDef>Expense Details</th>
              <td mat-cell *matCellDef="let e">
                <div class="item-title">{{ e.title }}</div>
                <div class="item-sub">
                  {{ e.merchant }} ·
                  <span class="cat-pill">{{ e.categoryName }}</span> ·
                  {{ e.expenseDate | date: 'mediumDate' }}
                </div>
                @if (e.overLimitReason) {
                  <div class="over-note">
                    <mat-icon class="over-icon">warning</mat-icon>
                    <span>Over-limit Reason: {{ e.overLimitReason }}</span>
                  </div>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef>Amount</th>
              <td mat-cell *matCellDef="let e" class="amount-cell">
                {{ e.amount | currency: e.currency }}
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let e">
                <span class="status-pill">{{ statusLabel(e.status) }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Workflow Actions</th>
              <td mat-cell *matCellDef="let e" class="actions-cell">
                @if (e.hasReceipt) {
                  <button
                    mat-icon-button
                    (click)="viewReceipt(e)"
                    matTooltip="View attached receipt document"
                    matTooltipPosition="above"
                    class="action-icon-btn"
                  >
                    <mat-icon color="primary">receipt</mat-icon>
                  </button>
                }
                <button
                  mat-icon-button
                  (click)="viewTimeline(e)"
                  matTooltip="View approval audit trail"
                  matTooltipPosition="above"
                  class="action-icon-btn"
                >
                  <mat-icon>history</mat-icon>
                </button>

                @if (canApprove(e)) {
                  <button
                    mat-icon-button
                    (click)="handleApprove(e)"
                    matTooltip="Approve this expense"
                    matTooltipPosition="above"
                    class="action-icon-btn approve-btn"
                  >
                    <mat-icon>check_circle</mat-icon>
                  </button>
                }
                @if (canEscalate(e)) {
                  <button
                    mat-icon-button
                    (click)="handleEscalate(e)"
                    matTooltip="Escalate expense to Finance review"
                    matTooltipPosition="above"
                    class="action-icon-btn escalate-btn"
                  >
                    <mat-icon>forward</mat-icon>
                  </button>
                }
                @if (canReject(e)) {
                  <button
                    mat-icon-button
                    color="warn"
                    (click)="handleReject(e)"
                    matTooltip="Reject expense with mandatory explanation"
                    matTooltipPosition="above"
                    class="action-icon-btn reject-btn"
                  >
                    <mat-icon>cancel</mat-icon>
                  </button>
                }
                @if (canReimburse(e)) {
                  <button
                    mat-flat-button
                    color="primary"
                    (click)="handleReimburse(e)"
                    matTooltip="Mark approved expense as reimbursed"
                    matTooltipPosition="above"
                    class="reimburse-btn"
                  >
                    <mat-icon>paid</mat-icon>
                    Mark Paid
                  </button>
                }
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </mat-card>
      </div>

      <!-- Mobile Cards View -->
      <div class="mobile-cards">
        @for (e of items(); track e.id) {
          <mat-card class="item-card">
            <div class="card-top">
              <div>
                <div class="item-title">{{ e.title }}</div>
                <div class="item-sub">
                  {{ e.submittedByName }} · {{ e.categoryName }}
                </div>
              </div>
              <div class="amount-text">
                {{ e.amount | currency: e.currency }}
              </div>
            </div>
            @if (e.overLimitReason) {
              <div class="over-note">
                <mat-icon class="over-icon">warning</mat-icon>
                <span>Over-limit: {{ e.overLimitReason }}</span>
              </div>
            }
            <div class="card-bottom">
              <span class="status-pill">{{ statusLabel(e.status) }}</span>
              <div class="card-actions">
                @if (e.hasReceipt) {
                  <button
                    mat-icon-button
                    (click)="viewReceipt(e)"
                    matTooltip="View receipt"
                  >
                    <mat-icon color="primary">receipt</mat-icon>
                  </button>
                }
                <button
                  mat-icon-button
                  (click)="viewTimeline(e)"
                  matTooltip="Audit trail"
                >
                  <mat-icon>history</mat-icon>
                </button>
                @if (canApprove(e)) {
                  <button
                    mat-icon-button
                    (click)="handleApprove(e)"
                    matTooltip="Approve"
                    class="approve-btn"
                  >
                    <mat-icon>check_circle</mat-icon>
                  </button>
                }
                @if (canEscalate(e)) {
                  <button
                    mat-icon-button
                    (click)="handleEscalate(e)"
                    matTooltip="Escalate"
                    class="escalate-btn"
                  >
                    <mat-icon>forward</mat-icon>
                  </button>
                }
                @if (canReject(e)) {
                  <button
                    mat-icon-button
                    color="warn"
                    (click)="handleReject(e)"
                    matTooltip="Reject"
                    class="reject-btn"
                  >
                    <mat-icon>cancel</mat-icon>
                  </button>
                }
                @if (canReimburse(e)) {
                  <button
                    mat-flat-button
                    color="primary"
                    (click)="handleReimburse(e)"
                    matTooltip="Mark as paid"
                  >
                    Mark Paid
                  </button>
                }
              </div>
            </div>
          </mat-card>
        }
      </div>
    }
  `,
  styles: [
    `
      .page-header {
        margin-bottom: 20px;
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
      .empty-card {
        text-align: center;
        padding: 48px 16px;
        color: #64748b;
        border-radius: 16px !important;
      }
      .empty-circle {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        background: #ede9fe;
        color: #7c3aed;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
      }
      .empty-circle mat-icon {
        font-size: 32px;
        width: 32px;
        height: 32px;
      }
      .empty-card h3 {
        font-size: 18px;
        font-weight: 700;
        color: #0f172a;
        margin: 0 0 6px;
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
        white-space: nowrap;
      }
      .action-icon-btn {
        margin-left: 2px;
      }
      .item-title {
        font-weight: 700;
        color: #1e293b;
      }
      .item-sub {
        font-size: 13px;
        color: #64748b;
        margin-top: 2px;
      }
      .cat-pill {
        background: #f1f5f9;
        color: #475569;
        padding: 1px 8px;
        border-radius: 6px;
        font-weight: 500;
      }
      .amount-cell {
        font-weight: 700;
        color: #0f172a;
        font-size: 15px;
      }
      .over-note {
        font-size: 12px;
        color: #92400e;
        background: #fef3c7;
        padding: 4px 8px;
        border-radius: 6px;
        margin-top: 6px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid #fde68a;
      }
      .over-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
        color: #d97706;
      }
      .status-pill {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        background: #fef3c7;
        color: #92400e;
        font-weight: 700;
      }
      .approve-btn {
        color: #16a34a !important;
      }
      .escalate-btn {
        color: #7c3aed !important;
      }
      .reject-btn {
        color: #dc2626 !important;
      }
      .reimburse-btn {
        height: 36px;
        font-size: 13px;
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
      .card-top {
        display: flex;
        justify-content: space-between;
        gap: 12px;
      }
      .card-bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 12px;
        padding-top: 8px;
        border-top: 1px solid #f1f5f9;
        flex-wrap: wrap;
        gap: 8px;
      }
      .card-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .amount-text {
        font-weight: 800;
        color: #0f172a;
        white-space: nowrap;
        font-size: 16px;
      }
      @media (max-width: 768px) {
        .desktop-table {
          display: none;
        }
        .mobile-cards {
          display: flex;
        }
      }
    `,
  ],
})
export class ApprovalsComponent implements OnInit {
  private readonly approvalService = inject(ApprovalService);
  private readonly expenseService = inject(ExpenseService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  readonly columns = ['employee', 'expense', 'amount', 'status', 'actions'];
  readonly items = signal<ApprovalQueueItemDto[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.approvalService
      .getQueue()
      .subscribe((res) => res.value && this.items.set(res.value));
  }

  canApprove(e: ApprovalQueueItemDto): boolean {
    return (
      (e.status === ExpenseStatus.PendingManager ||
        e.status === ExpenseStatus.PendingFinance) &&
      this.auth.hasControl('APPROVALS', 'APPROVE')
    );
  }

  canEscalate(e: ApprovalQueueItemDto): boolean {
    const role = this.auth.currentUser()?.role;
    return (
      e.status === ExpenseStatus.PendingManager &&
      (role === 'Manager' || role === 'TenantAdmin')
    );
  }

  canReject(e: ApprovalQueueItemDto): boolean {
    return (
      (e.status === ExpenseStatus.PendingManager ||
        e.status === ExpenseStatus.PendingFinance) &&
      this.auth.hasControl('APPROVALS', 'REJECT')
    );
  }

  canReimburse(e: ApprovalQueueItemDto): boolean {
    return (
      e.status === ExpenseStatus.Approved &&
      this.auth.hasControl('APPROVALS', 'REIMBURSE')
    );
  }

  statusLabel(status: ExpenseStatus): string {
    const map: Partial<Record<ExpenseStatus, string>> = {
      [ExpenseStatus.PendingManager]: 'Pending Manager',
      [ExpenseStatus.PendingFinance]: 'Pending Finance',
      [ExpenseStatus.Approved]: 'Approved',
    };
    return map[status] ?? 'Pending';
  }

  handleApprove(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog(
      {
        title: `Approve "${e.title}"?`,
        confirmLabel: 'Approve',
        requireComment: false,
        color: 'primary',
      },
      (comment) => this.approvalService.approve(e.id, { comment }),
    );
  }

  handleEscalate(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog(
      {
        title: `Escalate "${e.title}" to Finance?`,
        confirmLabel: 'Escalate',
        requireComment: false,
        color: 'primary',
      },
      (comment) => this.approvalService.escalate(e.id, { comment }),
    );
  }

  handleReject(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog(
      {
        title: `Reject "${e.title}"`,
        confirmLabel: 'Reject',
        requireComment: true,
        color: 'warn',
      },
      (comment) => this.approvalService.reject(e.id, { comment }),
    );
  }

  handleReimburse(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog(
      {
        title: `Mark "${e.title}" as Paid?`,
        confirmLabel: 'Mark Paid',
        requireComment: false,
        color: 'primary',
      },
      (comment) => this.approvalService.reimburse(e.id, { comment }),
    );
  }

  viewReceipt(e: ApprovalQueueItemDto): void {
    this.expenseService.getReceiptBlob(e.id).subscribe({
      next: (blob) => window.open(URL.createObjectURL(blob), '_blank'),
      error: () =>
        AlertService.alert(
          'Receipt Error',
          'Unable to retrieve receipt document.',
          'error',
        ),
    });
  }

  viewTimeline(e: ApprovalQueueItemDto): void {
    this.dialog.open<AuditTimelineDialogComponent, AuditTimelineDialogData>(
      AuditTimelineDialogComponent,
      {
        data: { expenseId: e.id, title: e.title },
        width: '500px',
        maxWidth: '95vw',
      },
    );
  }

  // Open decision dialog and invoke backend workflow transition with SweetAlert feedback
  private openDecisionDialog(
    data: DecisionDialogData,
    actionCall: (
      comment: string | null,
    ) => ReturnType<ApprovalService['approve']>,
  ): void {
    const ref = this.dialog.open<
      DecisionDialogComponent,
      DecisionDialogData,
      string
    >(DecisionDialogComponent, {
      data,
      width: '440px',
      maxWidth: '95vw',
    });

    ref.afterClosed().subscribe((comment) => {
      if (comment === undefined) return;
      actionCall(comment || null).subscribe({
        next: (res) => {
          if (res.isSuccess) {
            this.load();
            AlertService.toast('Approval decision recorded successfully!');
          } else {
            AlertService.alert(
              'Action Failed',
              res.failures[0] ?? 'Action failed.',
              'error',
            );
          }
        },
        error: (err: HttpErrorResponse) => {
          AlertService.alert(
            'Workflow Error',
            extractApiError(err, 'Action failed.'),
            'error',
          );
        },
      });
    });
  }
}
