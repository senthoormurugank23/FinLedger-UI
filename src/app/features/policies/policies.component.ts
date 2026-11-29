import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { extractApiError } from '../../core/models/api-result.model';
import { ApprovalPolicyDto } from '../../core/models/expense.models';
import { StatusType } from '../../core/models/user.models';
import { AuthService } from '../../core/services/auth.service';
import { PolicyService } from '../../core/services/policy.service';
import { PolicyDialogComponent } from './policy-dialog.component';

@Component({
  selector: 'app-policies',
  standalone: true,
  imports: [CurrencyPipe, MatCardModule, MatTableModule, MatButtonModule, MatIconModule, MatSlideToggleModule, MatDialogModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <h2>Approval Policies</h2>
      @if (canEdit) {
        <button mat-flat-button color="primary" (click)="openDialog(null)">
          <mat-icon>add</mat-icon>
          Add Policy
        </button>
      }
    </div>

    <div class="desktop-table">
      <mat-card>
        <table mat-table [dataSource]="policies()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Policy</th>
            <td mat-cell *matCellDef="let p">{{ p.name }}</td>
          </ng-container>

          <ng-container matColumnDef="managerLimit">
            <th mat-header-cell *matHeaderCellDef>Manager Limit</th>
            <td mat-cell *matCellDef="let p">{{ p.managerApprovalLimit | currency: currency() }}</td>
          </ng-container>

          <ng-container matColumnDef="maxAmount">
            <th mat-header-cell *matHeaderCellDef>Max Limit</th>
            <td mat-cell *matCellDef="let p">{{ p.maxExpenseAmount | currency: currency() }}</td>
          </ng-container>

          <ng-container matColumnDef="twoStep">
            <th mat-header-cell *matHeaderCellDef>Finance Escalation</th>
            <td mat-cell *matCellDef="let p">{{ p.requireFinanceAboveLimit ? 'Required above limit' : 'Manager only' }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Active</th>
            <td mat-cell *matCellDef="let p">
              <mat-slide-toggle [checked]="p.statusType === StatusType.Active" [disabled]="!canEdit" (change)="toggle(p)"></mat-slide-toggle>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p" class="actions-cell">
              @if (canEdit) {
                <button mat-icon-button (click)="openDialog(p)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
              }
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns;"></tr>
        </table>
      </mat-card>
    </div>

    <div class="mobile-cards">
      @for (p of policies(); track p.id) {
        <mat-card class="item-card">
          <div class="card-row">
            <div>
              <div class="item-title">{{ p.name }}</div>
              <div class="item-sub">Manager: {{ p.managerApprovalLimit | currency: currency() }} · Max: {{ p.maxExpenseAmount | currency: currency() }}</div>
            </div>
            <div class="card-actions">
              @if (canEdit) {
                <button mat-icon-button (click)="openDialog(p)"><mat-icon>edit</mat-icon></button>
                <mat-slide-toggle [checked]="p.statusType === StatusType.Active" (change)="toggle(p)"></mat-slide-toggle>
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
export class PoliciesComponent implements OnInit {
  private readonly service = inject(PolicyService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly StatusType = StatusType;
  readonly currency = this.auth.currency;
  readonly canEdit = this.auth.hasControl('POLICIES', 'EDIT');
  readonly columns = ['name', 'managerLimit', 'maxAmount', 'twoStep', 'status', 'actions'];
  readonly policies = signal<ApprovalPolicyDto[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getAll().subscribe((res) => res.value && this.policies.set(res.value));
  }

  openDialog(existing: ApprovalPolicyDto | null): void {
    const ref = this.dialog.open<PolicyDialogComponent, ApprovalPolicyDto | null, ApprovalPolicyDto>(
      PolicyDialogComponent,
      { data: existing, width: '440px', maxWidth: '95vw' }
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
        this.snackBar.open('Policy saved', 'Close', { duration: 2500 });
      }
    });
  }

  toggle(item: ApprovalPolicyDto): void {
    this.service.toggleStatus(item.id).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          const updated = res.value;
          this.policies.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        }
      },
      error: (err: HttpErrorResponse) => {
        this.snackBar.open(extractApiError(err, 'Action failed.'), 'Close', { duration: 3000 });
        this.load();
      },
    });
  }
}
