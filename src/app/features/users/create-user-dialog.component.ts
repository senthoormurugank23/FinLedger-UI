import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RoleDto, UserDto } from '../../core/models/user.models';
import { UserService } from '../../core/services/user.service';
import { extractApiError } from '../../core/models/api-result.model';

@Component({
  selector: 'app-create-user-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Add Team Member</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>First Name</mat-label>
          <input matInput formControlName="firstName" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Last Name</mat-label>
          <input matInput formControlName="lastName" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Temporary Password</mat-label>
          <input matInput type="password" formControlName="password" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Role</mat-label>
          <mat-select formControlName="roleId">
            @for (role of roles; track role.id) {
              <mat-option [value]="role.id">{{ role.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving()" (click)="save()">
        Create User
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; min-width: 280px; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px; font-size: 13px; }
  `],
})
export class CreateUserDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly dialogRef = inject(MatDialogRef<CreateUserDialogComponent, UserDto>);
  readonly roles = inject<RoleDto[]>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    roleId: [this.roles[this.roles.length - 1]?.id ?? 0, [Validators.required]],
  });

  // Create user via API and close dialog with created record
  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    this.userService.createUser(this.form.getRawValue()).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.dialogRef.close(res.value);
        } else {
          this.error.set(res.failures[0] ?? 'Could not create user.');
          this.saving.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(extractApiError(err, 'Could not create user.'));
        this.saving.set(false);
      },
    });
  }
}
