import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HttpErrorResponse } from '@angular/common/http';
import { RoleDto, StatusType, UserDto } from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';
import { AlertService } from '../../core/services/alert.service';
import { extractApiError } from '../../core/models/api-result.model';
import { CreateUserDialogComponent } from './create-user-dialog.component';

import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    MatCardModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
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
        <h2>Users &amp; Roles</h2>
        <p class="page-sub">
          Manage workspace team members and assign approval authority
        </p>
      </div>
      <button
        mat-flat-button
        color="primary"
        (click)="openCreateDialog()"
        class="add-btn"
        matTooltip="Add a new member to this company workspace"
        matTooltipPosition="above"
      >
        <mat-icon>person_add</mat-icon>
        Add Member
      </button>
    </div>

    <!-- Desktop Table View -->
    <div class="desktop-table">
      <mat-card class="table-card">
        @if (loading()) {
          <div class="shimmer-table">
            <div class="shimmer-header">
              <div class="shimmer-placeholder" style="width: 30%;"></div>
              <div class="shimmer-placeholder" style="width: 25%;"></div>
              <div class="shimmer-placeholder" style="width: 20%;"></div>
              <div class="shimmer-placeholder" style="width: 15%;"></div>
            </div>
            @for (row of [1, 2, 3, 4, 5]; track row) {
              <div class="shimmer-row">
                <div class="shimmer-placeholder" style="width: 32%;"></div>
                <div class="shimmer-placeholder" style="width: 24%;"></div>
                <div class="shimmer-placeholder" style="width: 18%;"></div>
                <div class="shimmer-placeholder" style="width: 14%;"></div>
              </div>
            }
          </div>
        } @else {
        <table mat-table [dataSource]="dataSource" matSort class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="firstName">
              User Details
            </th>
            <td mat-cell *matCellDef="let u">
              <div class="user-row">
                <div class="user-avatar-circle">
                  {{ (u.firstName[0] || 'U') + (u.lastName[0] || '') }}
                </div>
                <div>
                  <div class="user-name-text">
                    {{ u.firstName }} {{ u.lastName }}
                  </div>
                  <div class="user-email-text">{{ u.email }}</div>
                </div>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="email">
              Email
            </th>
            <td mat-cell *matCellDef="let u" class="email-cell">
              {{ u.email }}
            </td>
          </ng-container>

          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="roleName">
              Workspace Role
            </th>
            <td mat-cell *matCellDef="let u">
              <span class="role-badge" [attr.data-role]="u.roleName">{{
                u.roleName
              }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef mat-sort-header="statusType">
              Status
            </th>
            <td mat-cell *matCellDef="let u">
              <mat-slide-toggle
                [checked]="u.statusType === StatusType.Active"
                (change)="toggle(u)"
                [matTooltip]="
                  u.statusType === StatusType.Active
                    ? 'Deactivate user access'
                    : 'Activate user access'
                "
                matTooltipPosition="above"
                color="primary"
              >
                <span class="status-label">{{
                  u.statusType === StatusType.Active ? 'Active' : 'Inactive'
                }}</span>
              </mat-slide-toggle>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>

          <!-- No Data Template -->
          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell no-data-cell" [attr.colspan]="columns.length">
              <div class="empty-table-state">
                <mat-icon class="empty-table-icon">group</mat-icon>
                <div class="empty-table-title">No users found</div>
                <div class="empty-table-sub">
                  Click "Add Member" above to invite users to your workspace.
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
          aria-label="Select page of users"
        ></mat-paginator>
      </mat-card>
    </div>

    <!-- Mobile Cards View -->
    <div class="mobile-cards">
      @if (loading()) {
        @for (row of [1, 2, 3]; track row) {
          <mat-card class="user-card shimmer-card">
            <div class="shimmer-placeholder" style="width: 50%; height: 18px; margin-bottom: 8px;"></div>
            <div class="shimmer-placeholder" style="width: 65%; height: 13px; margin-bottom: 12px;"></div>
            <div class="shimmer-placeholder" style="width: 25%; height: 20px;"></div>
          </mat-card>
        }
      } @else {
        @if (users().length === 0) {
          <mat-card class="user-card">
            <div class="empty-table-state">
              <mat-icon class="empty-table-icon">group</mat-icon>
              <div class="empty-table-title">No users found</div>
              <div class="empty-table-sub">
                Click "Add Member" to invite a user.
              </div>
            </div>
          </mat-card>
        }
        @for (u of users(); track u.id) {
          <mat-card class="user-card">
            <div class="user-card-row">
              <div class="user-left">
                <div class="user-avatar-circle">
                  {{ (u.firstName[0] || 'U') + (u.lastName[0] || '') }}
                </div>
                <div>
                  <div class="user-name-text">
                    {{ u.firstName }} {{ u.lastName }}
                  </div>
                  <div class="user-email-text">{{ u.email }}</div>
                  <span class="role-badge" [attr.data-role]="u.roleName">{{
                    u.roleName
                  }}</span>
                </div>
              </div>
              <mat-slide-toggle
                [checked]="u.statusType === StatusType.Active"
                (change)="toggle(u)"
                color="primary"
                matTooltip="Toggle active status"
              ></mat-slide-toggle>
            </div>
          </mat-card>
        }
      }
    </div>
  `,
  styles: [
    `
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
      .user-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 6px 0;
      }
      .user-avatar-circle {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: #ede9fe;
        color: #7c3aed;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 13px;
        flex-shrink: 0;
      }
      .user-name-text {
        font-weight: 700;
        color: #1e293b;
      }
      .user-email-text {
        font-size: 12px;
        color: #64748b;
      }
      .email-cell {
        color: #475569;
        font-size: 14px;
      }
      .role-badge {
        display: inline-block;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        background: #ede9fe;
        color: #6d28d9;
        border: 1px solid #ddd6fe;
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
      .user-card {
        padding: 16px;
        border-radius: 14px !important;
      }
      .user-card-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .user-left {
        display: flex;
        align-items: center;
        gap: 12px;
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
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly dialog = inject(MatDialog);

  @ViewChild(MatSort) set matSort(sort: MatSort) {
    this.dataSource.sort = sort;
  }

  readonly StatusType = StatusType;
  readonly columns = ['name', 'email', 'role', 'status'];
  readonly dataSource = new MatTableDataSource<UserDto>([]);
  readonly users = signal<UserDto[]>([]);
  readonly roles = signal<RoleDto[]>([]);
  readonly loading = signal(false);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  ngOnInit(): void {
    this.load();
    this.userService
      .getRoles()
      .subscribe((res) => res.value && this.roles.set(res.value));
  }

  // Fetch paginated users from API with shimmer loading feedback
  load(): void {
    this.loading.set(true);
    const pageNum = this.pageIndex() + 1;
    this.userService.getUsers(pageNum, this.pageSize()).subscribe({
      next: (res) => {
        if (res.value) {
          this.dataSource.data = res.value.items;
          this.users.set(res.value.items);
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

  openCreateDialog(): void {
    const ref = this.dialog.open<CreateUserDialogComponent, RoleDto[], UserDto>(
      CreateUserDialogComponent,
      {
        data: this.roles(),
        width: '480px',
        maxWidth: '95vw',
      },
    );
    ref.afterClosed().subscribe((created) => {
      if (created) {
        this.load();
        AlertService.toast(
          `User "${created.firstName} ${created.lastName}" created successfully!`,
        );
      }
    });
  }

  // Toggle user active or suspended status
  toggle(u: UserDto): void {
    const nextStatus =
      u.statusType === StatusType.Active
        ? StatusType.Inactive
        : StatusType.Active;
    this.userService.toggleStatus(u.id).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          u.statusType = nextStatus;
          AlertService.toast(
            `User "${u.firstName}" marked ${nextStatus === StatusType.Active ? 'Active' : 'Inactive'}.`,
          );
        } else {
          AlertService.alert(
            'Update Failed',
            res.failures[0] ?? 'Toggle failed.',
            'error',
          );
        }
      },
      error: (err: HttpErrorResponse) =>
        AlertService.alert(
          'Error',
          extractApiError(err, 'Toggle failed.'),
          'error',
        ),
    });
  }
}
