import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto, ExpenseDto, ExpenseStatus } from '../../core/models/expense.models';
import { CategoryService } from '../../core/services/category.service';
import { ExpenseService } from '../../core/services/expense.service';
import { AlertService } from '../../core/services/alert.service';
import { ExpenseDialogComponent, ExpenseDialogData } from './expense-dialog.component';
import { AuditTimelineDialogComponent, AuditTimelineDialogData } from '../shared/audit-timeline-dialog.component';

@Component({
  selector: 'app-expenses',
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
        <h2>My Expenses</h2>
        <p class="page-sub">Track and submit personal business expenses</p>
      </div>
      <button
        mat-flat-button
        color="primary"
        (click)="openDialog(null)"
        class="new-btn"
        matTooltip="Record a new business expense"
        matTooltipPosition="above"
      >
        <mat-icon>add</mat-icon>
        New Expense
      </button>
    </div>

    <!-- Desktop Table View -->
    <div class="desktop-table">
      <mat-card class="table-card">
        @if (loading()) {
          <div class="shimmer-table">
            <div class="shimmer-header">
              <div class="shimmer-placeholder" style="width: 25%;"></div>
              <div class="shimmer-placeholder" style="width: 15%;"></div>
              <div class="shimmer-placeholder" style="width: 15%;"></div>
              <div class="shimmer-placeholder" style="width: 20%;"></div>
              <div class="shimmer-placeholder" style="width: 12%;"></div>
            </div>
            @for (row of [1, 2, 3, 4, 5]; track row) {
              <div class="shimmer-row">
                <div class="shimmer-placeholder" style="width: 28%;"></div>
                <div class="shimmer-placeholder" style="width: 16%;"></div>
                <div class="shimmer-placeholder" style="width: 14%;"></div>
                <div class="shimmer-placeholder" style="width: 20%;"></div>
                <div class="shimmer-placeholder" style="width: 14%;"></div>
              </div>
            }
          </div>
        } @else {
        <table mat-table [dataSource]="dataSource" matSort class="full-width">
          <ng-container matColumnDef="title">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="title">Expense Details</th>
            <td mat-cell *matCellDef="let e">
              <div class="item-title">{{ e.title }}</div>
              <div class="item-sub">{{ e.merchant }} · <span class="cat-pill">{{ e.categoryName }}</span></div>
            </td>
          </ng-container>

          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="expenseDate">Date</th>
            <td mat-cell *matCellDef="let e">{{ e.expenseDate | date: 'mediumDate' }}</td>
          </ng-container>

          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="amount">Amount</th>
            <td mat-cell *matCellDef="let e" class="amount-cell">{{ e.amount | currency: e.currency }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="status">Status</th>
            <td mat-cell *matCellDef="let e">
              <span class="status-pill" [attr.data-status]="e.status">{{ statusLabel(e.status) }}</span>
              @if (e.rejectionReason) {
                <div class="reject-note">
                  <mat-icon class="reject-icon">error_outline</mat-icon>
                  <span>{{ e.rejectionReason }}</span>
                </div>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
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
                matTooltip="View full audit approval history"
                matTooltipPosition="above"
                class="action-icon-btn"
              >
                <mat-icon>history</mat-icon>
              </button>
              @if (canEdit(e)) {
                <button
                  mat-icon-button
                  (click)="openDialog(e)"
                  matTooltip="Edit this expense draft"
                  matTooltipPosition="above"
                  class="action-icon-btn"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  color="primary"
                  (click)="submitExpense(e)"
                  matTooltip="Submit expense for manager approval"
                  matTooltipPosition="above"
                  class="action-icon-btn submit-action"
                >
                  <mat-icon>send</mat-icon>
                </button>
              }
              @if (e.status === ExpenseStatus.Draft) {
                <button
                  mat-icon-button
                  color="warn"
                  (click)="deleteDraft(e)"
                  matTooltip="Delete this draft permanently"
                  matTooltipPosition="above"
                  class="action-icon-btn delete-action"
                >
                  <mat-icon>delete_outline</mat-icon>
                </button>
              }
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns;"></tr>

          <!-- No Data Template -->
          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell no-data-cell" [attr.colspan]="columns.length">
              <div class="empty-table-state">
                <mat-icon class="empty-table-icon">inbox</mat-icon>
                <div class="empty-table-title">No expenses found</div>
                <div class="empty-table-sub">You have not recorded any business expenses yet. Click "New Expense" above.</div>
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
          aria-label="Select page of expenses"
        ></mat-paginator>
      </mat-card>
    </div>

    <!-- Mobile Cards View -->
    <div class="mobile-cards">
      @if (loading()) {
        @for (row of [1, 2, 3]; track row) {
          <mat-card class="item-card shimmer-card">
            <div class="shimmer-placeholder" style="width: 60%; height: 18px; margin-bottom: 8px;"></div>
            <div class="shimmer-placeholder" style="width: 40%; height: 13px; margin-bottom: 12px;"></div>
            <div class="shimmer-placeholder" style="width: 25%; height: 22px;"></div>
          </mat-card>
        }
      } @else {
        @if (expenses().length === 0) {
          <mat-card class="item-card">
            <div class="empty-table-state">
              <mat-icon class="empty-table-icon">inbox</mat-icon>
              <div class="empty-table-title">No expenses found</div>
              <div class="empty-table-sub">Click "New Expense" to add your first expense.</div>
            </div>
          </mat-card>
        }
        @for (e of expenses(); track e.id) {
          <mat-card class="item-card">
            <div class="card-top">
              <div>
                <div class="item-title">{{ e.title }}</div>
                <div class="item-sub">{{ e.merchant }} · {{ e.categoryName }} · {{ e.expenseDate | date: 'mediumDate' }}</div>
              </div>
              <div class="amount-text">{{ e.amount | currency: e.currency }}</div>
          </div>

          @if (e.rejectionReason) {
            <div class="reject-note">
              <mat-icon class="reject-icon">error_outline</mat-icon>
              <span>{{ e.rejectionReason }}</span>
            </div>
          }

          <div class="card-bottom">
            <span class="status-pill" [attr.data-status]="e.status">{{ statusLabel(e.status) }}</span>
            <div class="mobile-actions">
              @if (e.hasReceipt) {
                <button mat-icon-button (click)="viewReceipt(e)" matTooltip="View receipt"><mat-icon color="primary">receipt</mat-icon></button>
              }
              <button mat-icon-button (click)="viewTimeline(e)" matTooltip="Audit history"><mat-icon>history</mat-icon></button>
              @if (canEdit(e)) {
                <button mat-icon-button (click)="openDialog(e)" matTooltip="Edit"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button color="primary" (click)="submitExpense(e)" matTooltip="Submit"><mat-icon>send</mat-icon></button>
              }
              @if (e.status === ExpenseStatus.Draft) {
                <button mat-icon-button color="warn" (click)="deleteDraft(e)" matTooltip="Delete draft"><mat-icon>delete_outline</mat-icon></button>
              }
            </div>
          </div>
        </mat-card>
      }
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
    .new-btn {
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
      white-space: nowrap;
    }
    .action-icon-btn {
      margin-left: 2px;
    }
    .submit-action {
      color: #7c3aed !important;
    }
    .delete-action {
      color: #ef4444 !important;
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
    .reject-note {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #b91c1c;
      margin-top: 4px;
      background: #fef2f2;
      padding: 3px 8px;
      border-radius: 6px;
    }
    .reject-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }
    .status-pill {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: #e2e8f0;
      color: #334155;
    }
    .status-pill[data-status="2"], .status-pill[data-status="3"] {
      background: #fef3c7;
      color: #92400e;
    }
    .status-pill[data-status="4"], .status-pill[data-status="6"] {
      background: #dcfce7;
      color: #166534;
    }
    .status-pill[data-status="5"] {
      background: #fee2e2;
      color: #b91c1c;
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
  `],
})
export class ExpensesComponent implements OnInit {
  private readonly expenseService = inject(ExpenseService);
  private readonly categoryService = inject(CategoryService);
  private readonly dialog = inject(MatDialog);

  @ViewChild(MatSort) set matSort(sort: MatSort) {
    this.dataSource.sort = sort;
  }

  readonly ExpenseStatus = ExpenseStatus;
  readonly columns = ['title', 'date', 'amount', 'status', 'actions'];
  readonly dataSource = new MatTableDataSource<ExpenseDto>([]);
  readonly expenses = signal<ExpenseDto[]>([]);
  readonly categories = signal<CategoryDto[]>([]);
  readonly loading = signal(false);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  ngOnInit(): void {
    this.load();
    this.categoryService.getAll(true, 1, -1).subscribe((res) => res.value && this.categories.set(res.value.items));
  }

  // Fetch paginated expenses from API with shimmer loading feedback
  load(): void {
    this.loading.set(true);
    const pageNum = this.pageIndex() + 1;
    this.expenseService.getMyExpenses(pageNum, this.pageSize()).subscribe({
      next: (res) => {
        if (res.value) {
          this.dataSource.data = res.value.items;
          this.expenses.set(res.value.items);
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

  canEdit(e: ExpenseDto): boolean {
    return e.status === ExpenseStatus.Draft || e.status === ExpenseStatus.Rejected;
  }

  statusLabel(status: ExpenseStatus): string {
    const labels: Record<ExpenseStatus, string> = {
      [ExpenseStatus.Draft]: 'Draft',
      [ExpenseStatus.PendingManager]: 'Pending Manager',
      [ExpenseStatus.PendingFinance]: 'Pending Finance',
      [ExpenseStatus.Approved]: 'Approved',
      [ExpenseStatus.Rejected]: 'Rejected',
      [ExpenseStatus.Reimbursed]: 'Reimbursed',
    };
    return labels[status] ?? 'Unknown';
  }

  openDialog(existing: ExpenseDto | null): void {
    const ref = this.dialog.open<ExpenseDialogComponent, ExpenseDialogData, ExpenseDto>(
      ExpenseDialogComponent,
      { data: { existing, categories: this.categories() }, width: '540px', maxWidth: '95vw' }
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
        AlertService.toast('Expense saved successfully!');
      }
    });
  }

  // Prompt confirmation via SweetAlert and submit expense
  submitExpense(e: ExpenseDto): void {
    AlertService.confirm(
      'Submit Expense?',
      `Are you sure you want to submit "${e.title}" for approval?`,
      'Yes, Submit'
    ).then((ok) => {
      if (!ok) return;
      this.expenseService.submit(e.id).subscribe({
        next: (res) => {
          if (res.isSuccess) {
            this.load();
            AlertService.toast('Expense submitted for approval!');
          } else {
            AlertService.alert('Submission Failed', res.failures[0] ?? 'Submit failed.', 'error');
          }
        },
        error: (err: HttpErrorResponse) => {
          AlertService.alert('Submission Error', extractApiError(err, 'Submit failed.'), 'error');
        },
      });
    });
  }

  // Prompt destructive confirmation via SweetAlert and delete draft
  deleteDraft(e: ExpenseDto): void {
    AlertService.confirmDestructive(
      'Delete Draft?',
      `Are you sure you want to delete "${e.title}"? This cannot be undone.`
    ).then((ok) => {
      if (!ok) return;
      this.expenseService.deleteDraft(e.id).subscribe({
        next: (res) => {
          if (res.isSuccess) {
            this.expenses.update((list) => list.filter((item) => item.id !== e.id));
            this.dataSource.data = this.expenses();
            AlertService.toast('Draft expense deleted.');
          } else {
            AlertService.alert('Delete Failed', res.failures[0] ?? 'Delete failed.', 'error');
          }
        },
        error: (err: HttpErrorResponse) => {
          AlertService.alert('Delete Error', extractApiError(err, 'Delete failed.'), 'error');
        },
      });
    });
  }

  // Fetch protected receipt blob and open preview in a new window
  viewReceipt(e: ExpenseDto): void {
    this.expenseService.getReceiptBlob(e.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: () => AlertService.alert('Receipt Error', 'Unable to retrieve receipt document.', 'error'),
    });
  }

  viewTimeline(e: ExpenseDto): void {
    this.dialog.open<AuditTimelineDialogComponent, AuditTimelineDialogData>(AuditTimelineDialogComponent, {
      data: { expenseId: e.id, title: e.title },
      width: '500px',
      maxWidth: '95vw',
    });
  }
}
