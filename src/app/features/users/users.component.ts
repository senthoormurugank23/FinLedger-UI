import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ApproverOptionDto,
  DepartmentDto,
  OrgHierarchyNodeDto,
  OrgHierarchyResponse,
  RoleDto,
  RoleType,
  StatusType,
  UserDto,
} from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';
import { DepartmentService } from '../../core/services/department.service';
import { AlertService } from '../../core/services/alert.service';
import { extractApiError } from '../../core/models/api-result.model';
import { CreateUserDialogComponent, UserDialogData } from './create-user-dialog.component';
import {
  ReassignReportsDialogComponent,
  ReassignReportsDialogData,
} from './reassign-reports-dialog.component';
import {
  DepartmentsDialogComponent,
  DepartmentsDialogData,
} from './departments-dialog.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h2>Users &amp; Org Hierarchy</h2>
        <p class="page-sub">
          Manage workspace members, departments, and Manager → Finance approval lines
        </p>
      </div>
      <div class="header-actions">
        <button
          mat-stroked-button
          (click)="openDepartmentsDialog()"
          matTooltip="Manage departments and default Finance reviewers"
        >
          <mat-icon>apartment</mat-icon>
          Departments
        </button>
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
    </div>

    <mat-tab-group (selectedIndexChange)="onTabChange($event)" class="users-tabs">
      <!-- TAB 1: DIRECTORY -->
      <mat-tab>
        <ng-template mat-tab-label>
          <mat-icon class="tab-icon">group</mat-icon>
          Team Directory
        </ng-template>

        <div class="filters-bar">
          <mat-form-field appearance="outline" class="filter-search">
            <mat-label>Search name, email, title...</mat-label>
            <input
              matInput
              [(ngModel)]="searchTerm"
              (keyup.enter)="applyFilters()"
              placeholder="Search members"
            />
            <mat-icon matPrefix>search</mat-icon>
            @if (searchTerm) {
              <button mat-icon-button matSuffix (click)="searchTerm = ''; applyFilters()">
                <mat-icon>close</mat-icon>
              </button>
            }
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-select">
            <mat-label>Role</mat-label>
            <mat-select [(ngModel)]="filterRoleId" (selectionChange)="applyFilters()">
              <mat-option [value]="null">All Roles</mat-option>
              @for (r of roles(); track r.id) {
                <mat-option [value]="r.id">{{ r.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-select">
            <mat-label>Department</mat-label>
            <mat-select [(ngModel)]="filterDepartmentId" (selectionChange)="applyFilters()">
              <mat-option [value]="null">All Departments</mat-option>
              @for (d of departments(); track d.id) {
                <mat-option [value]="d.id">{{ d.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-select">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="filterStatus" (selectionChange)="applyFilters()">
              <mat-option [value]="null">All Statuses</mat-option>
              <mat-option [value]="StatusType.Active">Active</mat-option>
              <mat-option [value]="StatusType.Inactive">Inactive</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Desktop Table View -->
        <div class="desktop-table">
          <mat-card class="table-card">
            @if (loading()) {
              <div class="shimmer-table">
                @for (row of [1, 2, 3, 4, 5]; track row) {
                  <div class="shimmer-row">
                    <div class="shimmer-placeholder" style="width: 30%;"></div>
                    <div class="shimmer-placeholder" style="width: 18%;"></div>
                    <div class="shimmer-placeholder" style="width: 24%;"></div>
                    <div class="shimmer-placeholder" style="width: 14%;"></div>
                  </div>
                }
              </div>
            } @else {
              <table mat-table [dataSource]="dataSource" matSort class="full-width">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header="firstName">
                    Member
                  </th>
                  <td mat-cell *matCellDef="let u">
                    <div class="user-row">
                      <div class="user-avatar-circle">
                        {{ (u.firstName[0] || 'U') + (u.lastName[0] || '') }}
                      </div>
                      <div>
                        <div class="user-name-text">
                          {{ u.firstName }} {{ u.lastName }}
                          @if (u.employeeCode) {
                            <span class="emp-code">{{ u.employeeCode }}</span>
                          }
                        </div>
                        <div class="user-email-text">
                          {{ u.jobTitle ? u.jobTitle + ' · ' : '' }}{{ u.email }}
                        </div>
                      </div>
                    </div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="role">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header="roleName">
                    Role &amp; Dept
                  </th>
                  <td mat-cell *matCellDef="let u">
                    <div class="role-dept-cell">
                      <span class="role-badge" [attr.data-role]="u.roleName">{{ u.roleName }}</span>
                      @if (u.departmentName) {
                        <span class="dept-pill">{{ u.departmentName }}</span>
                      }
                    </div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="reporting">
                  <th mat-header-cell *matHeaderCellDef>
                    Reporting &amp; Finance Line
                  </th>
                  <td mat-cell *matCellDef="let u">
                    <div class="reporting-cell">
                      @if (u.roleType === RoleType.Employee) {
                        @if (u.managerName) {
                          <span class="line-chip mgr">Mgr: {{ u.managerName }}</span>
                        } @else {
                          <span class="line-chip warn">No Manager Assigned</span>
                        }
                      }
                      @if (u.roleType === RoleType.Manager) {
                        @if (u.financeReviewerName) {
                          <span class="line-chip fin">Fin: {{ u.financeReviewerName }}</span>
                        } @else {
                          <span class="line-chip warn">No Finance Assigned</span>
                        }
                        @if (u.directReportsCount > 0) {
                          <span class="line-chip count">{{ u.directReportsCount }} report(s)</span>
                        }
                      }
                      @if (u.roleType === RoleType.Finance && u.financeManagedCount > 0) {
                        <span class="line-chip count">Oversees {{ u.financeManagedCount }} user(s)</span>
                      }
                      @if (u.roleType === RoleType.TenantAdmin) {
                        <span class="line-chip admin">Workspace Owner</span>
                      }
                    </div>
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
                      color="primary"
                    >
                      <span class="status-label">{{
                        u.statusType === StatusType.Active ? 'Active' : 'Inactive'
                      }}</span>
                    </mat-slide-toggle>
                  </td>
                </ng-container>

                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef class="actions-header">Actions</th>
                  <td mat-cell *matCellDef="let u" class="actions-cell">
                    <button
                      mat-icon-button
                      (click)="openEditDialog(u)"
                      matTooltip="Edit member & reporting line"
                    >
                      <mat-icon>edit</mat-icon>
                    </button>
                    @if (u.directReportsCount > 0) {
                      <button
                        mat-icon-button
                        (click)="openReassignDialog(u, 'Manager')"
                        matTooltip="Reassign direct reports"
                      >
                        <mat-icon>swap_horiz</mat-icon>
                      </button>
                    }
                    @if (u.financeManagedCount > 0) {
                      <button
                        mat-icon-button
                        (click)="openReassignDialog(u, 'Finance')"
                        matTooltip="Reassign Finance-mapped managers"
                      >
                        <mat-icon>account_balance</mat-icon>
                      </button>
                    }
                  </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="columns"></tr>
                <tr mat-row *matRowDef="let row; columns: columns"></tr>

                <tr class="mat-row" *matNoDataRow>
                  <td class="mat-cell no-data-cell" [attr.colspan]="columns.length">
                    <div class="empty-table-state">
                      <mat-icon class="empty-table-icon">group</mat-icon>
                      <div class="empty-table-title">No users found</div>
                      <div class="empty-table-sub">
                        Adjust your filters or click "Add Member" above.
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
            ></mat-paginator>
          </mat-card>
        </div>

        <!-- Mobile Cards View -->
        <div class="mobile-cards">
          @for (u of users(); track u.id) {
            <mat-card class="user-card">
              <div class="user-card-row">
                <div class="user-left">
                  <div class="user-avatar-circle">
                    {{ (u.firstName[0] || 'U') + (u.lastName[0] || '') }}
                  </div>
                  <div>
                    <div class="user-name-text">{{ u.firstName }} {{ u.lastName }}</div>
                    <div class="user-email-text">{{ u.email }}</div>
                    <div class="role-dept-cell" style="margin-top: 6px;">
                      <span class="role-badge" [attr.data-role]="u.roleName">{{ u.roleName }}</span>
                      @if (u.managerName) {
                        <span class="line-chip mgr">Mgr: {{ u.managerName }}</span>
                      }
                      @if (u.financeReviewerName) {
                        <span class="line-chip fin">Fin: {{ u.financeReviewerName }}</span>
                      }
                    </div>
                  </div>
                </div>
                <div class="mobile-actions">
                  <button mat-icon-button (click)="openEditDialog(u)">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <mat-slide-toggle
                    [checked]="u.statusType === StatusType.Active"
                    (change)="toggle(u)"
                    color="primary"
                  />
                </div>
              </div>
            </mat-card>
          }
        </div>
      </mat-tab>

      <!-- TAB 2: ORG HIERARCHY -->
      <mat-tab>
        <ng-template mat-tab-label>
          <mat-icon class="tab-icon">account_tree</mat-icon>
          Org Hierarchy
        </ng-template>

        <div class="hierarchy-container">
          @if (hierarchyLoading()) {
            <mat-card class="table-card" style="padding: 24px;">
              Loading organization tree...
            </mat-card>
          } @else if (hierarchy()) {
            @if (hierarchy()!.unassignedEmployees.length > 0 || hierarchy()!.unassignedManagers.length > 0) {
              <mat-card class="unassigned-banner">
                <div class="unassigned-header">
                  <mat-icon>warning_amber</mat-icon>
                  <span>Unassigned Reporting Lines</span>
                </div>
                <div class="unassigned-grid">
                  @for (emp of hierarchy()!.unassignedEmployees; track emp.id) {
                    <div class="unassigned-item">
                      <div>
                        <strong>{{ emp.firstName }} {{ emp.lastName }}</strong>
                        <span class="unassigned-tag">Employee · Missing Manager</span>
                      </div>
                      <button mat-stroked-button color="primary" (click)="openEditDialog(emp)">
                        Assign Manager
                      </button>
                    </div>
                  }
                  @for (mgr of hierarchy()!.unassignedManagers; track mgr.id) {
                    <div class="unassigned-item">
                      <div>
                        <strong>{{ mgr.firstName }} {{ mgr.lastName }}</strong>
                        <span class="unassigned-tag">Manager · Missing Finance Reviewer</span>
                      </div>
                      <button mat-stroked-button color="primary" (click)="openEditDialog(mgr)">
                        Assign Finance
                      </button>
                    </div>
                  }
                </div>
              </mat-card>
            }

            <div class="tree-roots">
              @for (root of hierarchy()!.roots; track root.id) {
                <ng-container *ngTemplateOutlet="nodeTemplate; context: { $implicit: root, depth: 0 }"></ng-container>
              } @empty {
                <mat-card class="table-card" style="padding: 32px; text-align: center; color: #64748b;">
                  No reporting hierarchy configured yet. Assign Managers to Employees and Finance Reviewers to Managers to build your org tree.
                </mat-card>
              }
            </div>
          }
        </div>
      </mat-tab>
    </mat-tab-group>

    <ng-template #nodeTemplate let-node let-depth="depth">
      <div class="tree-node" [style.margin-left.px]="depth * 24">
        <div class="node-card" [attr.data-role]="node.roleName">
          <div class="node-left">
            <div class="user-avatar-circle">{{ node.fullName[0] || 'U' }}</div>
            <div>
              <div class="node-name">
                {{ node.fullName }}
                <span class="role-badge" [attr.data-role]="node.roleName">{{ node.roleName }}</span>
                @if (node.departmentName) {
                  <span class="dept-pill">{{ node.departmentName }}</span>
                }
              </div>
              <div class="node-sub">
                {{ node.jobTitle ? node.jobTitle + ' · ' : '' }}{{ node.email }}
              </div>
            </div>
          </div>
          @if (node.children.length > 0) {
            <span class="children-count">{{ node.children.length }} direct</span>
          }
        </div>
        @for (child of node.children; track child.id) {
          <ng-container *ngTemplateOutlet="nodeTemplate; context: { $implicit: child, depth: depth + 1 }"></ng-container>
        }
      </div>
    </ng-template>
  `,
  styles: [`
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .page-header h2 {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      color: #0f172a;
    }
    .page-sub {
      margin: 4px 0 0;
      color: #64748b;
      font-size: 13.5px;
    }
    .header-actions {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    .add-btn {
      border-radius: 10px !important;
      font-weight: 600;
    }
    .tab-icon {
      margin-right: 8px;
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .filters-bar {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin: 16px 0 8px;
    }
    .filter-search {
      flex: 2;
      min-width: 220px;
    }
    .filter-select {
      flex: 1;
      min-width: 150px;
    }
    .table-card {
      border-radius: 16px !important;
      overflow: hidden;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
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
      color: #6d28d9;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
      flex-shrink: 0;
    }
    .user-name-text {
      font-weight: 700;
      color: #0f172a;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .emp-code {
      font-size: 11px;
      color: #64748b;
      background: #f1f5f9;
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 600;
    }
    .user-email-text {
      font-size: 12px;
      color: #64748b;
    }
    .role-dept-cell {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .role-badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      background: #ede9fe;
      color: #6d28d9;
    }
    .role-badge[data-role='TenantAdmin'] { background: #fef3c7; color: #b45309; }
    .role-badge[data-role='Finance'] { background: #dbeafe; color: #1d4ed8; }
    .role-badge[data-role='Manager'] { background: #dcfce7; color: #15803d; }
    .dept-pill {
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      background: #f1f5f9;
      color: #475569;
    }
    .reporting-cell {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .line-chip {
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
    }
    .line-chip.mgr { background: #ecfdf5; color: #047857; }
    .line-chip.fin { background: #eff6ff; color: #1d4ed8; }
    .line-chip.warn { background: #fef3c7; color: #b45309; }
    .line-chip.count { background: #f3e8ff; color: #7e22ce; }
    .line-chip.admin { background: #f1f5f9; color: #475569; }
    .actions-header, .actions-cell {
      text-align: right;
      white-space: nowrap;
    }
    .status-label {
      font-size: 12.5px;
      font-weight: 600;
      color: #475569;
    }
    .hierarchy-container {
      padding-top: 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .unassigned-banner {
      border-radius: 14px !important;
      border: 1px solid #fcd34d;
      background: #fffbeb !important;
      padding: 16px;
    }
    .unassigned-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      color: #b45309;
      margin-bottom: 12px;
    }
    .unassigned-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 10px;
    }
    .unassigned-item {
      background: #fff;
      border: 1px solid #fde68a;
      border-radius: 10px;
      padding: 10px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .unassigned-tag {
      display: block;
      font-size: 11.5px;
      color: #b45309;
    }
    .tree-roots {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .tree-node {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .node-card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #7c3aed;
      border-radius: 12px;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .node-card[data-role='Finance'] { border-left-color: #2563eb; }
    .node-card[data-role='Manager'] { border-left-color: #16a34a; }
    .node-card[data-role='TenantAdmin'] { border-left-color: #d97706; }
    .node-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .node-name {
      font-weight: 700;
      font-size: 14px;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .node-sub {
      font-size: 12px;
      color: #64748b;
      margin-top: 2px;
    }
    .children-count {
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
      background: #f8fafc;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid #e2e8f0;
    }
    .mobile-cards { display: none; }
    @media (max-width: 820px) {
      .desktop-table { display: none; }
      .mobile-cards { display: flex; flex-direction: column; gap: 10px; }
      .user-card { border-radius: 14px !important; padding: 14px !important; }
      .user-card-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .user-left { display: flex; align-items: center; gap: 10px; }
      .mobile-actions { display: flex; align-items: center; gap: 4px; }
    }
    .empty-table-state { padding: 40px 16px; text-align: center; color: #64748b; }
    .empty-table-icon { font-size: 40px; width: 40px; height: 40px; color: #cbd5e1; margin-bottom: 8px; }
    .empty-table-title { font-weight: 700; font-size: 15px; color: #334155; }
    .empty-table-sub { font-size: 13px; margin-top: 4px; }
    .shimmer-table { padding: 16px; }
    .shimmer-row { display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid #f1f5f9; }
    .shimmer-placeholder { height: 14px; border-radius: 6px; background: #e2e8f0; }
  `],
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly departmentService = inject(DepartmentService);
  private readonly dialog = inject(MatDialog);

  readonly StatusType = StatusType;
  readonly RoleType = RoleType;
  readonly columns = ['name', 'role', 'reporting', 'status', 'actions'];

  readonly dataSource = new MatTableDataSource<UserDto>([]);
  readonly users = signal<UserDto[]>([]);
  readonly roles = signal<RoleDto[]>([]);
  readonly approvers = signal<ApproverOptionDto[]>([]);
  readonly departments = signal<DepartmentDto[]>([]);
  readonly hierarchy = signal<OrgHierarchyResponse | null>(null);
  readonly loading = signal(false);
  readonly hierarchyLoading = signal(false);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  searchTerm = '';
  filterRoleId: number | null = null;
  filterDepartmentId: number | null = null;
  filterStatus: StatusType | null = null;

  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }
  @ViewChild(MatPaginator) paginator?: MatPaginator;

  ngOnInit(): void {
    this.loadMetadata();
    this.loadUsers();
  }

  loadMetadata(): void {
    this.userService.getRoles().subscribe((res) => {
      if (res.isSuccess && res.value) this.roles.set(res.value);
    });
    this.userService.getApprovers().subscribe((res) => {
      if (res.isSuccess && res.value) this.approvers.set(res.value);
    });
    this.departmentService.getDepartments().subscribe((res) => {
      if (res.isSuccess && res.value) this.departments.set(res.value);
    });
  }

  loadUsers(): void {
    this.loading.set(true);
    this.userService
      .getUsers(this.pageIndex() + 1, this.pageSize(), {
        search: this.searchTerm,
        roleId: this.filterRoleId,
        departmentId: this.filterDepartmentId,
        statusType: this.filterStatus,
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.isSuccess && res.value) {
            this.users.set(res.value.items);
            this.dataSource.data = res.value.items;
            this.totalCount.set(res.value.totalCount);
          }
        },
        error: () => this.loading.set(false),
      });
  }

  loadHierarchy(): void {
    this.hierarchyLoading.set(true);
    this.userService.getHierarchy().subscribe({
      next: (res) => {
        this.hierarchyLoading.set(false);
        if (res.isSuccess && res.value) this.hierarchy.set(res.value);
      },
      error: () => this.hierarchyLoading.set(false),
    });
  }

  onTabChange(index: number): void {
    if (index === 1) {
      this.loadHierarchy();
    }
  }

  applyFilters(): void {
    this.pageIndex.set(0);
    this.loadUsers();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadUsers();
  }

  openCreateDialog(): void {
    const ref = this.dialog.open<CreateUserDialogComponent, UserDialogData, UserDto>(
      CreateUserDialogComponent,
      {
        width: '560px',
        data: {
          mode: 'create',
          roles: this.roles(),
          approvers: this.approvers(),
          departments: this.departments(),
        },
      }
    );

    ref.afterClosed().subscribe((created) => {
      if (created) {
        AlertService.toast('Team member added successfully.', 'success');
        this.loadMetadata();
        this.loadUsers();
        this.loadHierarchy();
      }
    });
  }

  openEditDialog(user: UserDto): void {
    const ref = this.dialog.open<CreateUserDialogComponent, UserDialogData, UserDto>(
      CreateUserDialogComponent,
      {
        width: '560px',
        data: {
          mode: 'edit',
          user,
          roles: this.roles(),
          approvers: this.approvers(),
          departments: this.departments(),
        },
      }
    );

    ref.afterClosed().subscribe((updated) => {
      if (updated) {
        AlertService.toast('Member updated successfully.', 'success');
        this.loadMetadata();
        this.loadUsers();
        this.loadHierarchy();
      }
    });
  }

  openReassignDialog(user: UserDto, assignmentType: 'Manager' | 'Finance'): void {
    const ref = this.dialog.open<ReassignReportsDialogComponent, ReassignReportsDialogData, number>(
      ReassignReportsDialogComponent,
      {
        width: '460px',
        data: {
          sourceUser: user,
          approvers: this.approvers(),
          assignmentType,
        },
      }
    );

    ref.afterClosed().subscribe((count) => {
      if (count !== undefined) {
        AlertService.toast(`Reassigned ${count} user(s) successfully.`, 'success');
        this.loadMetadata();
        this.loadUsers();
        this.loadHierarchy();
      }
    });
  }

  openDepartmentsDialog(): void {
    const ref = this.dialog.open<DepartmentsDialogComponent, DepartmentsDialogData, DepartmentDto[]>(
      DepartmentsDialogComponent,
      {
        width: '560px',
        data: { approvers: this.approvers() },
      }
    );

    ref.afterClosed().subscribe(() => {
      this.loadMetadata();
      this.loadUsers();
    });
  }

  toggle(user: UserDto): void {
    this.userService.toggleStatus(user.id).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          AlertService.toast(
            `${user.firstName} is now ${res.value.statusType === StatusType.Active ? 'Active' : 'Inactive'}.`,
            'success'
          );
          this.loadMetadata();
          this.loadUsers();
        } else {
          const msg = res.failures[0] ?? 'Status update failed.';
          AlertService.alert('Cannot Deactivate', msg, 'warning');
          this.loadUsers();
        }
      },
      error: (err: HttpErrorResponse) => {
        AlertService.alert('Error', extractApiError(err, 'Status update failed.'), 'error');
        this.loadUsers();
      },
    });
  }
}
