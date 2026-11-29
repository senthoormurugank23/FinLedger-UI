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
import { CategoryDto, ExpenseDto, ExpenseStatus } from '../../core/models/expense.models';
import { CategoryService } from '../../core/services/category.service';
import { ExpenseService } from '../../core/services/expense.service';
import { ExpenseDialogComponent, ExpenseDialogData } from './expense-dialog.component';
import { AuditTimelineDialogComponent, AuditTimelineDialogData } from '../shared/audit-timeline-dialog.component';

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, MatCardModule, MatTableModule, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <h2>My Expenses</h2>
      <button mat-flat-button color="primary" (click)="openDialog(null)">
        <mat-icon>add</mat-icon>
        New Expense
      </button>
    </div>

    <div class="desktop-table">
      <mat-card>
        <table mat-table [dataSource]="expenses()" class="full-width">
          <ng-container matColumnDef="title">
            <th mat-header-cell *matHeaderCellDef>Expense</th>
            <td mat-cell *matCellDef="let e">
              <div class="item-title">{{ e.title }}</div>
              <div class="item-sub">{{ e.merchant }} · {{ e.categoryName }}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date</th>
            <td mat-cell *matCellDef="let e">{{ e.expenseDate | date: 'mediumDate' }}</td>
          </ng-container>

          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef>Amount</th>
            <td mat-cell *matCellDef="let e">{{ e.amount | currency: e.currency }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let e">
              <span class="status-pill" [attr.data-status]="e.status">{{ statusLabel(e.status) }}</span>
              @if (e.rejectionReason) {
                <div class="reject-note">{{ e.rejectionReason }}</div>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let e" class="actions-cell">
              @if (e.hasReceipt) {
                <button mat-icon-button (click)="viewReceipt(e)" title="View Receipt"><mat-icon>receipt</mat-icon></button>
              }
              <button mat-icon-button (click)="viewTimeline(e)" title="Audit Timeline"><mat-icon>history</mat-icon></button>
              @if (canEdit(e)) {
                <button mat-icon-button (click)="openDialog(e)" title="Edit"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button color="primary" (click)="submitExpense(e)" title="Submit"><mat-icon>send</mat-icon></button>
              }
              @if (e.status === ExpenseStatus.Draft) {
                <button mat-icon-button color="warn" (click)="deleteDraft(e)" title="Delete"><mat-icon>delete</mat-icon></button>
              }
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns;"></tr>
        </table>
      </mat-card>
    </div>

    <div class="mobile-cards">
      @for (e of expenses(); track e.id) {
        <mat-card class="item-card">
          <div class="card-top">
            <div>
              <div class="item-title">{{ e.title }}</div>
              <div class="item-sub">{{ e.merchant }} · {{ e.categoryName }} · {{ e.expenseDate | date: 'mediumDate' }}</div>
            </div>
            <div class="amount-text">{{ e.amount | currency: e.currency }}</div>
          </div>
          <div class="card-bottom">
            <span class="status-pill" [attr.data-status]="e.status">{{ statusLabel(e.status) }}</span>
            <div>
              @if (e.hasReceipt) {
                <button mat-icon-button (click)="viewReceipt(e)"><mat-icon>receipt</mat-icon></button>
              }
              <button mat-icon-button (click)="viewTimeline(e)"><mat-icon>history</mat-icon></button>
              @if (canEdit(e)) {
                <button mat-icon-button (click)="openDialog(e)"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button color="primary" (click)="submitExpense(e)"><mat-icon>send</mat-icon></button>
              }
              @if (e.status === ExpenseStatus.Draft) {
                <button mat-icon-button color="warn" (click)="deleteDraft(e)"><mat-icon>delete</mat-icon></button>
              }
            </div>
          </div>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; gap: 12px; flex-wrap: wrap; }
    h2 { margin: 0; font-weight: 600; }
    .full-width { width: 100%; }
    .actions-cell { text-align: right; white-space: nowrap; }
    .item-title { font-weight: 600; }
    .item-sub { font-size: 12px; color: #64748b; }
    .reject-note { font-size: 12px; color: #b91c1c; margin-top: 2px; }
    .status-pill { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: 500; background: #e2e8f0; color: #334155; }
    .status-pill[data-status="2"], .status-pill[data-status="3"] { background: #fef3c7; color: #92400e; }
    .status-pill[data-status="4"], .status-pill[data-status="6"] { background: #dcfce7; color: #166534; }
    .status-pill[data-status="5"] { background: #fee2e2; color: #b91c1c; }
    .mobile-cards { display: none; flex-direction: column; gap: 12px; }
    .item-card { padding: 14px; }
    .card-top { display: flex; justify-content: space-between; gap: 12px; }
    .card-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; }
    .amount-text { font-weight: 700; white-space: nowrap; }
    @media (max-width: 720px) { .desktop-table { display: none; } .mobile-cards { display: flex; } }
  `],
})
export class ExpensesComponent implements OnInit {
  private readonly expenseService = inject(ExpenseService);
  private readonly categoryService = inject(CategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly ExpenseStatus = ExpenseStatus;
  readonly columns = ['title', 'date', 'amount', 'status', 'actions'];
  readonly expenses = signal<ExpenseDto[]>([]);
  readonly categories = signal<CategoryDto[]>([]);

  ngOnInit(): void {
    this.load();
    this.categoryService.getAll(true).subscribe((res) => res.value && this.categories.set(res.value));
  }

  load(): void {
    this.expenseService.getMyExpenses().subscribe((res) => res.value && this.expenses.set(res.value));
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
      { data: { existing, categories: this.categories() }, width: '520px', maxWidth: '95vw' }
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
        this.snackBar.open('Expense saved', 'Close', { duration: 2500 });
      }
    });
  }

  submitExpense(e: ExpenseDto): void {
    this.expenseService.submit(e.id).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.load();
          this.snackBar.open('Expense submitted for approval', 'Close', { duration: 2500 });
        } else {
          this.snackBar.open(res.failures[0] ?? 'Submit failed.', 'Close', { duration: 3000 });
        }
      },
      error: (err: HttpErrorResponse) => this.snackBar.open(extractApiError(err, 'Submit failed.'), 'Close', { duration: 3000 }),
    });
  }

  deleteDraft(e: ExpenseDto): void {
    this.expenseService.deleteDraft(e.id).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.expenses.update((list) => list.filter((item) => item.id !== e.id));
          this.snackBar.open('Draft deleted', 'Close', { duration: 2500 });
        }
      },
      error: (err: HttpErrorResponse) => this.snackBar.open(extractApiError(err, 'Delete failed.'), 'Close', { duration: 3000 }),
    });
  }

  // Fetch protected receipt blob with JWT and open preview in a new browser tab
  viewReceipt(e: ExpenseDto): void {
    this.expenseService.getReceiptBlob(e.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: () => this.snackBar.open('Unable to load receipt.', 'Close', { duration: 3000 }),
    });
  }

  viewTimeline(e: ExpenseDto): void {
    this.dialog.open<AuditTimelineDialogComponent, AuditTimelineDialogData>(AuditTimelineDialogComponent, {
      data: { expenseId: e.id, title: e.title },
      width: '480px',
      maxWidth: '95vw',
    });
  }
}
