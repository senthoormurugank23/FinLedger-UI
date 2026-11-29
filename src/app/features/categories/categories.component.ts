import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto } from '../../core/models/expense.models';
import { StatusType } from '../../core/models/user.models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { CategoryDialogComponent } from './category-dialog.component';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CurrencyPipe, MatCardModule, MatTableModule, MatButtonModule, MatIconModule, MatSlideToggleModule, MatDialogModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <h2>Expense Categories</h2>
      @if (canEdit) {
        <button mat-flat-button color="primary" (click)="openDialog(null)">
          <mat-icon>add</mat-icon>
          Add Category
        </button>
      }
    </div>

    <div class="desktop-table">
      <mat-card>
        <table mat-table [dataSource]="categories()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let c">{{ c.name }}</td>
          </ng-container>

          <ng-container matColumnDef="description">
            <th mat-header-cell *matHeaderCellDef>Description</th>
            <td mat-cell *matCellDef="let c">{{ c.description || '—' }}</td>
          </ng-container>

          <ng-container matColumnDef="maxAmount">
            <th mat-header-cell *matHeaderCellDef>Max Limit</th>
            <td mat-cell *matCellDef="let c">{{ c.maxAmount ? (c.maxAmount | currency: currency()) : 'No limit' }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Active</th>
            <td mat-cell *matCellDef="let c">
              <mat-slide-toggle [checked]="c.statusType === StatusType.Active" [disabled]="!canEdit" (change)="toggle(c)"></mat-slide-toggle>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let c" class="actions-cell">
              @if (canEdit) {
                <button mat-icon-button (click)="openDialog(c)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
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
            </div>
            <div class="card-actions">
              @if (canEdit) {
                <button mat-icon-button (click)="openDialog(c)"><mat-icon>edit</mat-icon></button>
                <mat-slide-toggle [checked]="c.statusType === StatusType.Active" (change)="toggle(c)"></mat-slide-toggle>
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
    .actions-cell { text-align: right; }
    .mobile-cards { display: none; flex-direction: column; gap: 12px; }
    .item-card { padding: 14px; }
    .card-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .card-actions { display: flex; align-items: center; gap: 6px; }
    .item-title { font-weight: 600; }
    .item-sub { font-size: 13px; color: #64748b; }
    @media (max-width: 720px) { .desktop-table { display: none; } .mobile-cards { display: flex; } }
  `],
})
export class CategoriesComponent implements OnInit {
  private readonly service = inject(CategoryService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly StatusType = StatusType;
  readonly currency = this.auth.currency;
  readonly canEdit = this.auth.hasControl('CATEGORIES', 'EDIT');
  readonly columns = ['name', 'description', 'maxAmount', 'status', 'actions'];
  readonly categories = signal<CategoryDto[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getAll().subscribe((res) => res.value && this.categories.set(res.value));
  }

  openDialog(existing: CategoryDto | null): void {
    const ref = this.dialog.open<CategoryDialogComponent, CategoryDto | null, CategoryDto>(
      CategoryDialogComponent,
      { data: existing, width: '420px', maxWidth: '95vw' }
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
        this.snackBar.open('Category saved', 'Close', { duration: 2500 });
      }
    });
  }

  toggle(item: CategoryDto): void {
    this.service.toggleStatus(item.id).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          const updated = res.value;
          this.categories.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        }
      },
      error: (err: HttpErrorResponse) => {
        this.snackBar.open(extractApiError(err, 'Action failed.'), 'Close', { duration: 3000 });
        this.load();
      },
    });
  }
}
