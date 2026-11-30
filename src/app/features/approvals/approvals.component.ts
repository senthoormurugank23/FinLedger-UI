import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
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
import {
  MatPaginator,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    MatCardModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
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

    <!-- Desktop Table View -->
    <div class="desktop-table">
      <mat-card class="table-card">
        @if (loading()) {
          <div class="shimmer-table">
            <div class="shimmer-header">
              <div class="shimmer-placeholder" style="width: 20%;"></div>
              <div class="shimmer-placeholder" style="width: 25%;"></div>
              <div class="shimmer-placeholder" style="width: 15%;"></div>
              <div class="shimmer-placeholder" style="width: 15%;"></div>
              <div class="shimmer-placeholder" style="width: 18%;"></div>
            </div>
            @for (row of [1, 2, 3, 4, 5]; track row) {
              <div class="shimmer-row">
                <div class="shimmer-placeholder" style="width: 22%;"></div>
                <div class="shimmer-placeholder" style="width: 26%;"></div>
                <div class="shimmer-placeholder" style="width: 14%;"></div>
                <div class="shimmer-placeholder" style="width: 16%;"></div>
                <div class="shimmer-placeholder" style="width: 18%;"></div>
              </div>
            }
          </div>
        } @else {
          <table mat-table [dataSource]="dataSource" matSort class="full-width">
            <ng-container matColumnDef="employee">
              <th
                mat-header-cell
                *matHeaderCellDef
                mat-sort-header="submittedByName"
              >
                Submitted By
              </th>
              <td mat-cell *matCellDef="let e">
                <div class="item-title">{{ e.submittedByName }}</div>
                <div class="item-sub">{{ e.submittedByEmail }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="expense">
              <th mat-header-cell *matHeaderCellDef mat-sort-header="title">
                Expense Details
              </th>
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
              <th mat-header-cell *matHeaderCellDef mat-sort-header="amount">
                Amount
              </th>
              <td mat-cell *matCellDef="let e" class="amount-cell">
                {{ e.amount | currency: e.currency }}
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header="status">
                Status
              </th>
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

            <!-- No Data Template -->
            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell no-data-cell" [attr.colspan]="columns.length">
                <div class="empty-table-state">
                  <mat-icon class="empty-table-icon"
                    >check_circle_outline</mat-icon
                  >
                  <div class="empty-table-title">No pending approvals</div>
                  <div class="empty-table-sub">
                    All team expenses in your queue have been approved,
                    reimbursed, or processed.
                  </div>
                </div>
              </td>
            </tr>
          </table>
        }

        <mat-paginator
          [length]="totalCount()"
          [pageSize]="pageSize()"
          [pageIndex]="pageIndex()"
          [pageSizeOptions]="[5, 10, 25, 50]"
          (page)="onPageChange($event)"
          showFirstLastButtons
          aria-label="Select page of approvals"
        ></mat-paginator>
      </mat-card>
    </div>

    <!-- Mobile Cards View -->
    <div class="mobile-cards">
      @if (loading()) {
        @for (row of [1, 2, 3]; track row) {
          <mat-card class="item-card shimmer-card">
            <div
              class="shimmer-placeholder"
              style="width: 55%; height: 18px; margin-bottom: 8px;"
            ></div>
            <div
              class="shimmer-placeholder"
              style="width: 45%; height: 13px; margin-bottom: 12px;"
            ></div>
            <div
              class="shimmer-placeholder"
              style="width: 28%; height: 22px;"
            ></div>
          </mat-card>
        }
      } @else {
        @if (items().length === 0) {
          <mat-card class="item-card">
            <div class="empty-table-state">
              <mat-icon class="empty-table-icon">check_circle_outline</mat-icon>
              <div class="empty-table-title">No pending approvals</div>
              <div class="empty-table-sub">
                All expenses have been reviewed.
              </div>
            </div>
          </mat-card>
        }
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
      }
    </div>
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
        line-height: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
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

  @ViewChild(MatSort) set matSort(sort: MatSort) {
    this.dataSource.sort = sort;
  }

  readonly columns = ['employee', 'expense', 'amount', 'status', 'actions'];
  readonly dataSource = new MatTableDataSource<ApprovalQueueItemDto>([]);
  readonly items = signal<ApprovalQueueItemDto[]>([]);
  readonly loading = signal(false);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  ngOnInit(): void {
    this.load();
  }

  // Fetch paginated approvals queue from API with shimmer loading feedback
  load(): void {
    this.loading.set(true);
    const pageNum = this.pageIndex() + 1;
    this.approvalService.getQueue(pageNum, this.pageSize()).subscribe({
      next: (res) => {
        if (res.value) {
          this.dataSource.data = res.value.items;
          this.items.set(res.value.items);
          this.totalCount.set(res.value.totalCount);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // Handle paginator page and size change events
  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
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
