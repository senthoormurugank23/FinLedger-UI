import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { extractApiError } from '../../core/models/api-result.model';
import { ApprovalQueueItemDto } from '../../core/models/approval.models';
import { ExpenseStatus } from '../../core/models/expense.models';
import { ApprovalService } from '../../core/services/approval.service';
import { AuthService } from '../../core/services/auth.service';
import { ExpenseService } from '../../core/services/expense.service';
import { AuditTimelineDialogComponent, AuditTimelineDialogData } from '../shared/audit-timeline-dialog.component';
import { DecisionDialogComponent, DecisionDialogData } from '../shared/decision-dialog.component';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, MatCardModule, MatTableModule, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <h2>Approvals Queue</h2>
    </div>

    @if (items().length === 0) {
      <mat-card class="empty-card">
        <mat-icon color="primary">check_circle</mat-icon>
        <p>No pending expenses in your queue.</p>
      </mat-card>
    } @else {
      <div class="desktop-table">
        <mat-card>
          <table mat-table [dataSource]="items()" class="full-width">
            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef>Employee</th>
              <td mat-cell *matCellDef="let e">
                <div class="item-title">{{ e.submittedByName }}</div>
                <div class="item-sub">{{ e.submittedByEmail }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="expense">
              <th mat-header-cell *matHeaderCellDef>Expense</th>
              <td mat-cell *matCellDef="let e">
                <div class="item-title">{{ e.title }}</div>
                <div class="item-sub">{{ e.merchant }} · {{ e.categoryName }} · {{ e.expenseDate | date: 'mediumDate' }}</div>
                @if (e.overLimitReason) {
                  <div class="over-note">Over-limit reason: {{ e.overLimitReason }}</div>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef>Amount</th>
              <td mat-cell *matCellDef="let e">
                <strong>{{ e.amount | currency: e.currency }}</strong>
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let e">
                <span class="status-pill">{{ statusLabel(e.status) }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let e" class="actions-cell">
                @if (e.hasReceipt) {
                  <button mat-icon-button (click)="viewReceipt(e)" title="View Receipt"><mat-icon>receipt</mat-icon></button>
                }
                <button mat-icon-button (click)="viewTimeline(e)" title="Timeline"><mat-icon>history</mat-icon></button>

                @if (canApprove(e)) {
                  <button mat-icon-button color="primary" (click)="handleApprove(e)" title="Approve"><mat-icon>check_circle</mat-icon></button>
                }
                @if (canEscalate(e)) {
                  <button mat-icon-button (click)="handleEscalate(e)" title="Escalate to Finance"><mat-icon>forward</mat-icon></button>
                }
                @if (canReject(e)) {
                  <button mat-icon-button color="warn" (click)="handleReject(e)" title="Reject"><mat-icon>cancel</mat-icon></button>
                }
                @if (canReimburse(e)) {
                  <button mat-stroked-button color="primary" (click)="handleReimburse(e)">Mark Paid</button>
                }
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns;"></tr>
          </table>
        </mat-card>
      </div>

      <div class="mobile-cards">
        @for (e of items(); track e.id) {
          <mat-card class="item-card">
            <div class="card-top">
              <div>
                <div class="item-title">{{ e.title }}</div>
                <div class="item-sub">{{ e.submittedByName }} · {{ e.categoryName }}</div>
              </div>
              <div class="amount-text">{{ e.amount | currency: e.currency }}</div>
            </div>
            @if (e.overLimitReason) {
              <div class="over-note">Over-limit: {{ e.overLimitReason }}</div>
            }
            <div class="card-actions">
              @if (e.hasReceipt) {
                <button mat-icon-button (click)="viewReceipt(e)"><mat-icon>receipt</mat-icon></button>
              }
              <button mat-icon-button (click)="viewTimeline(e)"><mat-icon>history</mat-icon></button>
              @if (canApprove(e)) {
                <button mat-icon-button color="primary" (click)="handleApprove(e)"><mat-icon>check_circle</mat-icon></button>
              }
              @if (canEscalate(e)) {
                <button mat-icon-button (click)="handleEscalate(e)"><mat-icon>forward</mat-icon></button>
              }
              @if (canReject(e)) {
                <button mat-icon-button color="warn" (click)="handleReject(e)"><mat-icon>cancel</mat-icon></button>
              }
              @if (canReimburse(e)) {
                <button mat-stroked-button color="primary" (click)="handleReimburse(e)">Mark Paid</button>
              }
            </div>
          </mat-card>
        }
      </div>
    }
  `,
  styles: [`
    .page-header { margin-bottom: 16px; }
    h2 { margin: 0; font-weight: 600; }
    .empty-card { text-align: center; padding: 40px 16px; color: #64748b; }
    .full-width { width: 100%; }
    .actions-cell { text-align: right; white-space: nowrap; }
    .item-title { font-weight: 600; }
    .item-sub { font-size: 12px; color: #64748b; }
    .over-note { font-size: 12px; color: #92400e; background: #fef3c7; padding: 4px 8px; border-radius: 6px; margin-top: 6px; display: inline-block; }
    .status-pill { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 12px; background: #fef3c7; color: #92400e; font-weight: 500; }
    .mobile-cards { display: none; flex-direction: column; gap: 12px; }
    .item-card { padding: 14px; }
    .card-top { display: flex; justify-content: space-between; gap: 12px; }
    .card-actions { display: flex; align-items: center; justify-content: flex-end; gap: 4px; margin-top: 10px; flex-wrap: wrap; }
    .amount-text { font-weight: 700; white-space: nowrap; }
    @media (max-width: 720px) { .desktop-table { display: none; } .mobile-cards { display: flex; } }
  `],
})
export class ApprovalsComponent implements OnInit {
  private readonly approvalService = inject(ApprovalService);
  private readonly expenseService = inject(ExpenseService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly columns = ['employee', 'expense', 'amount', 'status', 'actions'];
  readonly items = signal<ApprovalQueueItemDto[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.approvalService.getQueue().subscribe((res) => res.value && this.items.set(res.value));
  }

  canApprove(e: ApprovalQueueItemDto): boolean {
    return (e.status === ExpenseStatus.PendingManager || e.status === ExpenseStatus.PendingFinance)
      && this.auth.hasControl('APPROVALS', 'APPROVE');
  }

  canEscalate(e: ApprovalQueueItemDto): boolean {
    const role = this.auth.currentUser()?.role;
    return e.status === ExpenseStatus.PendingManager && (role === 'Manager' || role === 'TenantAdmin');
  }

  canReject(e: ApprovalQueueItemDto): boolean {
    return (e.status === ExpenseStatus.PendingManager || e.status === ExpenseStatus.PendingFinance)
      && this.auth.hasControl('APPROVALS', 'REJECT');
  }

  canReimburse(e: ApprovalQueueItemDto): boolean {
    return e.status === ExpenseStatus.Approved && this.auth.hasControl('APPROVALS', 'REIMBURSE');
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
    this.openDecisionDialog({ title: `Approve "${e.title}"?`, confirmLabel: 'Approve', requireComment: false, color: 'primary' }, (comment) =>
      this.approvalService.approve(e.id, { comment })
    );
  }

  handleEscalate(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog({ title: `Escalate "${e.title}" to Finance?`, confirmLabel: 'Escalate', requireComment: false, color: 'primary' }, (comment) =>
      this.approvalService.escalate(e.id, { comment })
    );
  }

  handleReject(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog({ title: `Reject "${e.title}"`, confirmLabel: 'Reject', requireComment: true, color: 'warn' }, (comment) =>
      this.approvalService.reject(e.id, { comment })
    );
  }

  handleReimburse(e: ApprovalQueueItemDto): void {
    this.openDecisionDialog({ title: `Mark "${e.title}" as Paid?`, confirmLabel: 'Mark Paid', requireComment: false, color: 'primary' }, (comment) =>
      this.approvalService.reimburse(e.id, { comment })
    );
  }

  viewReceipt(e: ApprovalQueueItemDto): void {
    this.expenseService.getReceiptBlob(e.id).subscribe({
      next: (blob) => window.open(URL.createObjectURL(blob), '_blank'),
      error: () => this.snackBar.open('Unable to load receipt.', 'Close', { duration: 3000 }),
    });
  }

  viewTimeline(e: ApprovalQueueItemDto): void {
    this.dialog.open<AuditTimelineDialogComponent, AuditTimelineDialogData>(AuditTimelineDialogComponent, {
      data: { expenseId: e.id, title: e.title },
      width: '480px',
      maxWidth: '95vw',
    });
  }

  private openDecisionDialog(
    data: DecisionDialogData,
    actionCall: (comment: string | null) => ReturnType<ApprovalService['approve']>
  ): void {
    const ref = this.dialog.open<DecisionDialogComponent, DecisionDialogData, string>(DecisionDialogComponent, {
      data,
      width: '420px',
      maxWidth: '95vw',
    });

    ref.afterClosed().subscribe((comment) => {
      if (comment === undefined) return;
      actionCall(comment || null).subscribe({
        next: (res) => {
          if (res.isSuccess) {
            this.load();
            this.snackBar.open('Updated successfully', 'Close', { duration: 2500 });
          } else {
            this.snackBar.open(res.failures[0] ?? 'Action failed.', 'Close', { duration: 3000 });
          }
        },
        error: (err: HttpErrorResponse) => this.snackBar.open(extractApiError(err, 'Action failed.'), 'Close', { duration: 3000 }),
      });
    });
  }
}
