import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto } from '../../core/models/expense.models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { AlertService } from '../../core/services/alert.service';

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>{{ existing ? 'edit' : 'add_box' }}</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ existing ? 'Edit Category' : 'New Category' }}</h2>
        <span class="dialog-sub">Configure spending category details</span>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      @if (error()) {
        <div class="error-banner">
          <mat-icon class="err-icon">error_outline</mat-icon>
          <span>{{ error() }}</span>
        </div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Category Name</mat-label>
          <input matInput formControlName="name" placeholder="e.g. Travel / Equipment" maxlength="100" />
          <mat-icon matPrefix class="form-prefix-icon">label</mat-icon>
          @if (form.controls.name.hasError('required')) {
            <mat-error>Category name is required.</mat-error>
          } @else if (form.controls.name.hasError('minlength')) {
            <mat-error>At least 2 characters.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Max Spend Limit ({{ currency() }}, optional)</mat-label>
          <input matInput type="number" formControlName="maxAmount" placeholder="Leave empty for unlimited" min="0.01" step="0.01" />
          <mat-icon matPrefix class="form-prefix-icon">payments</mat-icon>
          @if (form.controls.maxAmount.hasError('min')) {
            <mat-error>Must be greater than 0.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description (Optional)</mat-label>
          <textarea matInput formControlName="description" rows="2" placeholder="Brief note about what belongs here" maxlength="250"></textarea>
          <mat-icon matPrefix class="form-prefix-icon">description</mat-icon>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close matTooltip="Discard changes">Cancel</button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="form.invalid || saving()"
        (click)="save()"
        matTooltip="Save category configuration"
        matTooltipPosition="above"
      >
        <mat-icon>save</mat-icon>
        Save Category
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 24px 10px;
    }
    .header-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #ede9fe;
      color: #7c3aed;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .dialog-title {
      margin: 0 !important;
      padding: 0 !important;
      font-size: 19px !important;
      font-weight: 800 !important;
      color: #0f172a;
    }
    .dialog-sub {
      font-size: 13px;
      color: #64748b;
    }
    .dialog-content {
      padding: 10px 24px !important;
    }
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 6px;
      min-width: 300px;
    }
    .full-width {
      width: 100%;
    }
    .form-prefix-icon {
      color: #7c3aed;
      margin-right: 6px;
    }
    .dialog-actions {
      padding: 16px 24px !important;
      gap: 8px;
      border-top: 1px solid #f1f5f9;
    }
    .error-banner {
      background: #fee2e2;
      color: #b91c1c;
      padding: 10px 12px;
      border-radius: 8px;
      margin-bottom: 12px;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .err-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
  `],
})
export class CategoryDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CategoryService);
  private readonly auth = inject(AuthService);
  private readonly dialogRef = inject(MatDialogRef<CategoryDialogComponent, CategoryDto>);
  readonly existing = inject<CategoryDto | null>(MAT_DIALOG_DATA);

  readonly currency = this.auth.currency;
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control(this.existing?.name ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]),
    maxAmount: this.fb.control<number | null>(this.existing?.maxAmount ?? null, [Validators.min(0.01)]),
    description: this.fb.nonNullable.control(this.existing?.description ?? '', [Validators.maxLength(250)]),
  });

  // Save new category or update existing category definition
  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name,
      maxAmount: raw.maxAmount,
      description: raw.description || null,
    };
    const req$ = this.existing ? this.service.update(this.existing.id, payload) : this.service.create(payload);

    req$.subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.dialogRef.close(res.value);
        } else {
          const failure = res.failures[0] ?? 'Save failed.';
          this.error.set(failure);
          AlertService.alert('Category Save Failed', failure, 'error');
          this.saving.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        const message = extractApiError(err, 'Save failed.');
        this.error.set(message);
        AlertService.alert('Category Error', message, 'error');
        this.saving.set(false);
      },
    });
  }
}
