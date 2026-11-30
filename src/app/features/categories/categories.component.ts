import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto } from '../../core/models/expense.models';
import { StatusType } from '../../core/models/user.models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { AlertService } from '../../core/services/alert.service';
import { CategoryDialogComponent } from './category-dialog.component';

@Component({
  selector: 'app-categories',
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
        <h2>Expense Categories</h2>
        <p class="page-sub">Configure spending categories and optional budget limits</p>
      </div>
      @if (canEdit) {
        <button
          mat-flat-button
          color="primary"
          (click)="openDialog(null)"
          class="add-btn"
          matTooltip="Create a new expense category"
          matTooltipPosition="above"
        >
          <mat-icon>add</mat-icon>
          Add Category
        </button>
      }
    </div>

    <div class="desktop-table">
      <mat-card class="table-card">
        <table mat-table [dataSource]="categories()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Category Name</th>
            <td mat-cell *matCellDef="let c" class="cat-name-cell">
              <div class="cat-icon-row">
                <div class="cat-avatar">
                  <mat-icon>label</mat-icon>
                </div>
                <strong>{{ c.name }}</strong>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="description">
            <th mat-header-cell *matHeaderCellDef>Description</th>
            <td mat-cell *matCellDef="let c" class="desc-cell">{{ c.description || '—' }}</td>
          </ng-container>

          <ng-container matColumnDef="maxAmount">
            <th mat-header-cell *matHeaderCellDef>Category Limit</th>
            <td mat-cell *matCellDef="let c">
              @if (c.maxAmount) {
                <span class="limit-pill">{{ c.maxAmount | currency: currency() }}</span>
              } @else {
                <span class="no-limit-text">No limit set</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let c">
              <mat-slide-toggle
                [checked]="c.statusType === StatusType.Active"
                [disabled]="!canEdit"
                (change)="toggle(c)"
                [matTooltip]="c.statusType === StatusType.Active ? 'Click to deactivate' : 'Click to activate'"
                matTooltipPosition="above"
                color="primary"
              >
                <span class="status-label">{{ c.statusType === StatusType.Active ? 'Active' : 'Inactive' }}</span>
              </mat-slide-toggle>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let c" class="actions-cell">
              @if (canEdit) {
                <button
                  mat-icon-button
                  (click)="openDialog(c)"
                  matTooltip="Edit category name and limit"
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

    <div class="mobile-cards">
      @for (c of categories(); track c.id) {
        <mat-card class="item-card">
          <div class="card-row">
            <div>
              <div class="item-title">{{ c.name }}</div>
              <div class="item-sub">{{ c.description || 'No description' }}</div>
              <div class="item-limit">
                Limit: <strong>{{ c.maxAmount ? (c.maxAmount | currency: currency()) : 'No limit' }}</strong>
              </div>
            </div>
            <div class="card-actions">
              @if (canEdit) {
                <button mat-icon-button (click)="openDialog(c)" matTooltip="Edit"><mat-icon>edit</mat-icon></button>
                <mat-slide-toggle
                  [checked]="c.statusType === StatusType.Active"
                  (change)="toggle(c)"
                  color="primary"
                  matTooltip="Toggle active status"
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
    .cat-icon-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .cat-avatar {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: #ede9fe;
      color: #7c3aed;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .cat-avatar mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .desc-cell {
      color: #64748b;
      font-size: 13px;
    }
    .limit-pill {
      background: #ede9fe;
      color: #6d28d9;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 13px;
      border: 1px solid #ddd6fe;
    }
    .no-limit-text {
      color: #94a3b8;
      font-size: 13px;
      font-style: italic;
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
      color: #64748b;
      margin-top: 2px;
    }
    .item-limit {
      font-size: 13px;
      color: #6d28d9;
      margin-top: 4px;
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
export class CategoriesComponent implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  readonly StatusType = StatusType;
  readonly columns = ['name', 'description', 'maxAmount', 'status', 'actions'];
  readonly categories = signal<CategoryDto[]>([]);
  readonly canEdit = this.auth.hasControl('CATEGORIES', 'EDIT');
  readonly currency = this.auth.currency;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.categoryService.getAll(false).subscribe((res) => res.value && this.categories.set(res.value));
  }

  openDialog(existing: CategoryDto | null): void {
    const ref = this.dialog.open<CategoryDialogComponent, CategoryDto | null, CategoryDto>(CategoryDialogComponent, {
      data: existing,
      width: '460px',
      maxWidth: '95vw',
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
        AlertService.toast(`Category "${saved.name}" saved!`);
      }
    });
  }

  // Toggle category active or inactive status
  toggle(c: CategoryDto): void {
    const nextStatus = c.statusType === StatusType.Active ? StatusType.Inactive : StatusType.Active;
    this.categoryService.toggleStatus(c.id).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          c.statusType = nextStatus;
          AlertService.toast(`Category "${c.name}" marked ${nextStatus === StatusType.Active ? 'Active' : 'Inactive'}.`);
        } else {
          AlertService.alert('Update Failed', res.failures[0] ?? 'Toggle failed.', 'error');
        }
      },
      error: (err: HttpErrorResponse) => AlertService.alert('Error', extractApiError(err, 'Toggle failed.'), 'error'),
    });
  }
}
