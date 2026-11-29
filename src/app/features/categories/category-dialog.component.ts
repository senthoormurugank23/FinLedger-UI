import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto } from '../../core/models/expense.models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ existing ? 'Edit Category' : 'New Category' }}</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Category Name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Max Limit ({{ currency() }}, optional)</mat-label>
          <input matInput type="number" formControlName="maxAmount" placeholder="Leave empty for no limit" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="2"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving()" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; min-width: 280px; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px; font-size: 13px; }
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
    name: this.fb.nonNullable.control(this.existing?.name ?? '', [Validators.required]),
    maxAmount: this.fb.control<number | null>(this.existing?.maxAmount ?? null, [Validators.min(0.01)]),
    description: this.fb.nonNullable.control(this.existing?.description ?? ''),
  });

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
          this.error.set(res.failures[0] ?? 'Save failed.');
          this.saving.set(false);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(extractApiError(err, 'Save failed.'));
        this.saving.set(false);
      },
    });
  }
}
