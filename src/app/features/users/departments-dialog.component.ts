import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { extractApiError } from '../../core/models/api-result.model';
import { ApproverOptionDto, DepartmentDto, RoleType, StatusType } from '../../core/models/user.models';
import { DepartmentService } from '../../core/services/department.service';

export interface DepartmentsDialogData {
  approvers: ApproverOptionDto[];
}

@Component({
  selector: 'app-departments-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>apartment</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">Departments &amp; Cost Centers</h2>
        <span class="dialog-sub">Group teams and set default Finance reviewers</span>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="save()" class="dept-form">
        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Department Name</mat-label>
            <input matInput formControlName="name" placeholder="Engineering" maxlength="100" />
            @if (form.controls.name.hasError('required')) {
              <mat-error>Department name is required.</mat-error>
            } @else if (form.controls.name.hasError('minlength')) {
              <mat-error>At least 2 characters.</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Code (Optional)</mat-label>
            <input matInput formControlName="code" placeholder="ENG" maxlength="30" />
            @if (form.controls.code.hasError('pattern')) {
              <mat-error>Letters, numbers, - and _ only.</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Default Finance Reviewer (Optional)</mat-label>
          <mat-select formControlName="defaultFinanceUserId">
            <mat-option [value]="null">None</mat-option>
            @for (fin of financeOptions(); track fin.id) {
              <mat-option [value]="fin.id">{{ fin.fullName }} ({{ fin.roleName }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="form-actions">
          @if (editingId()) {
            <button mat-button type="button" (click)="cancelEdit()">Cancel Edit</button>
          }
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
            <mat-icon>{{ editingId() ? 'save' : 'add' }}</mat-icon>
            {{ editingId() ? 'Update Department' : 'Add Department' }}
          </button>
        </div>
      </form>

      <div class="dept-list">
        @for (d of departments(); track d.id) {
          <div class="dept-row" [class.inactive]="d.statusType !== StatusType.Active">
            <div class="dept-info">
              <div class="dept-name">
                {{ d.name }}
                @if (d.code) {
                  <span class="dept-code">{{ d.code }}</span>
                }
              </div>
              <div class="dept-meta">
                {{ d.memberCount }} active member(s)
                @if (d.defaultFinanceUserName) {
                  · Finance: {{ d.defaultFinanceUserName }}
                }
              </div>
            </div>
            <div class="dept-controls">
              <button mat-icon-button type="button" (click)="startEdit(d)" title="Edit">
                <mat-icon>edit</mat-icon>
              </button>
              <mat-slide-toggle
                [checked]="d.statusType === StatusType.Active"
                (change)="toggleStatus(d)"
                color="primary"
              />
            </div>
          </div>
        } @empty {
          <div class="empty-msg">No departments created yet.</div>
        }
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button [mat-dialog-close]="departments()">Done</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header { display: flex; align-items: center; gap: 12px; padding: 20px 24px 10px; }
    .header-icon-box { width: 44px; height: 44px; border-radius: 12px; background: #ede9fe; color: #7c3aed; display: flex; align-items: center; justify-content: center; }
    .dialog-title { margin: 0 !important; padding: 0 !important; font-size: 18px !important; font-weight: 800 !important; }
    .dialog-sub { font-size: 13px; color: #64748b; }
    .dialog-content { padding: 10px 24px !important; max-height: 70vh; }
    .dept-form { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 16px; }
    .two-col { display: grid; grid-template-columns: 2fr 1fr; gap: 10px; }
    .full-width { width: 100%; }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; }
    .dept-list { display: flex; flex-direction: column; gap: 8px; }
    .dept-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 10px; background: #fff; }
    .dept-row.inactive { opacity: 0.6; }
    .dept-name { font-weight: 700; font-size: 14px; color: #0f172a; display: flex; align-items: center; gap: 8px; }
    .dept-code { font-size: 11px; background: #ede9fe; color: #6d28d9; padding: 2px 6px; border-radius: 4px; font-weight: 600; }
    .dept-meta { font-size: 12px; color: #64748b; margin-top: 2px; }
    .dept-controls { display: flex; align-items: center; gap: 6px; }
    .empty-msg { text-align: center; padding: 20px; color: #94a3b8; font-size: 13px; }
    .dialog-actions { padding: 12px 24px !important; border-top: 1px solid #f1f5f9; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 10px 12px; border-radius: 8px; margin-bottom: 12px; font-size: 13px; }
  `],
})
export class DepartmentsDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly departmentService = inject(DepartmentService);
  readonly data = inject<DepartmentsDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<DepartmentsDialogComponent, DepartmentDto[]>);

  readonly StatusType = StatusType;
  readonly departments = signal<DepartmentDto[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly financeOptions = computed(() =>
    this.data.approvers.filter(
      (a) => a.roleType === RoleType.Finance || a.roleType === RoleType.TenantAdmin
    )
  );

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    code: ['', [Validators.maxLength(30), Validators.pattern(/^[A-Za-z0-9_-]*$/)]],
    defaultFinanceUserId: [null as number | null],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.departmentService.getDepartments().subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) this.departments.set(res.value);
      },
    });
  }

  startEdit(dept: DepartmentDto): void {
    this.editingId.set(dept.id);
    this.form.patchValue({
      name: dept.name,
      code: dept.code ?? '',
      defaultFinanceUserId: dept.defaultFinanceUserId ?? null,
    });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.form.reset({ name: '', code: '', defaultFinanceUserId: null });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name ?? '',
      code: raw.code || null,
      defaultFinanceUserId: raw.defaultFinanceUserId ?? null,
    };

    const id = this.editingId();
    const obs = id
      ? this.departmentService.updateDepartment(id, payload)
      : this.departmentService.createDepartment(payload);

    obs.subscribe({
      next: (res) => {
        this.saving.set(false);
        if (res.isSuccess) {
          this.cancelEdit();
          this.load();
        } else {
          this.error.set(res.failures[0] ?? 'Save failed.');
        }
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(extractApiError(err, 'Save failed.'));
      },
    });
  }

  toggleStatus(dept: DepartmentDto): void {
    this.departmentService.toggleStatus(dept.id).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.departments.update((list) =>
            list.map((d) => (d.id === dept.id ? res.value! : d))
          );
        }
      },
    });
  }
}
