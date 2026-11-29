import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { HttpErrorResponse } from '@angular/common/http';
import { RoleDto, StatusType, UserDto } from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';
import { extractApiError } from '../../core/models/api-result.model';
import { CreateUserDialogComponent } from './create-user-dialog.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-header">
      <h2>Users &amp; Roles</h2>
      <button mat-flat-button color="primary" (click)="openCreateDialog()">
        <mat-icon>person_add</mat-icon>
        Add User
      </button>
    </div>

    <div class="desktop-table">
      <mat-card>
        <table mat-table [dataSource]="users()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let u">{{ u.firstName }} {{ u.lastName }}</td>
          </ng-container>

          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef>Email</th>
            <td mat-cell *matCellDef="let u">{{ u.email }}</td>
          </ng-container>

          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Role</th>
            <td mat-cell *matCellDef="let u">{{ u.roleName }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Active</th>
            <td mat-cell *matCellDef="let u">
              <mat-slide-toggle [checked]="u.statusType === StatusType.Active" (change)="toggle(u)"></mat-slide-toggle>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns;"></tr>
        </table>
      </mat-card>
    </div>

    <div class="mobile-cards">
      @for (u of users(); track u.id) {
        <mat-card class="user-card">
          <div class="user-card-row">
            <div>
              <div class="user-name">{{ u.firstName }} {{ u.lastName }}</div>
              <div class="user-meta">{{ u.email }} · {{ u.roleName }}</div>
            </div>
            <mat-slide-toggle [checked]="u.statusType === StatusType.Active" (change)="toggle(u)"></mat-slide-toggle>
          </div>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; gap: 12px; flex-wrap: wrap; }
    h2 { margin: 0; font-weight: 600; }
    .full-width { width: 100%; }
    .mobile-cards { display: none; flex-direction: column; gap: 12px; }
    .user-card { padding: 14px; }
    .user-card-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .user-name { font-weight: 600; }
    .user-meta { font-size: 13px; color: #64748b; }
    @media (max-width: 720px) {
      .desktop-table { display: none; }
      .mobile-cards { display: flex; }
    }
  `],
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly StatusType = StatusType;
  readonly columns = ['name', 'email', 'role', 'status'];
  readonly users = signal<UserDto[]>([]);
  readonly roles = signal<RoleDto[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.userService.getUsers().subscribe((res) => res.value && this.users.set(res.value));
    this.userService.getRoles().subscribe((res) => res.value && this.roles.set(res.value));
  }

  openCreateDialog(): void {
    const ref = this.dialog.open<CreateUserDialogComponent, RoleDto[], UserDto>(
      CreateUserDialogComponent,
      { data: this.roles(), width: '420px', maxWidth: '95vw' }
    );
    ref.afterClosed().subscribe((created) => {
      if (created) {
        this.users.update((list) => [created, ...list]);
        this.snackBar.open('User created', 'Close', { duration: 2500 });
      }
    });
  }

  toggle(user: UserDto): void {
    this.userService.toggleStatus(user.id).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          const updated = res.value;
          this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
        }
      },
      error: (err: HttpErrorResponse) => {
        this.snackBar.open(extractApiError(err, 'Action failed.'), 'Close', { duration: 3000 });
        this.loadData();
      },
    });
  }
}
