import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto, ExpenseDto } from '../../core/models/expense.models';
import { AuthService } from '../../core/services/auth.service';
import { ExpenseService } from '../../core/services/expense.service';

export interface ExpenseDialogData {
  existing: ExpenseDto | null;
  categories: CategoryDto[];
}

@Component({
  selector: 'app-expense-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.existing ? 'Edit Expense' : 'New Expense' }}</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Title</mat-label>
          <input matInput formControlName="title" placeholder="Client Lunch / Flight Ticket" />
        </mat-form-field>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Merchant</mat-label>
            <input matInput formControlName="merchant" placeholder="IndiGo / Uber" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Category</mat-label>
            <mat-select formControlName="categoryId">
              @for (c of data.categories; track c.id) {
                <mat-option [value]="c.id">{{ c.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Amount ({{ currency() }})</mat-label>
            <input matInput type="number" formControlName="amount" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Expense Date</mat-label>
            <input matInput type="date" formControlName="expenseDate" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="2"></textarea>
        </mat-form-field>

        <div class="file-row">
          <button mat-stroked-button type="button" (click)="fileInput.click()">
            <mat-icon>attach_file</mat-icon>
            {{ selectedFile()?.name || data.existing?.receiptFileName || 'Attach Receipt (PDF / JPG / PNG)' }}
          </button>
          <input #fileInput type="file" hidden accept=".pdf,.jpg,.jpeg,.png" (change)="onFileSelected($event)" />
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="actions-wrap">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-stroked-button color="primary" [disabled]="form.invalid || saving()" (click)="save(false)">
        Save Draft
      </button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving()" (click)="save(true)">
        Submit
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 600px) { .two-col { grid-template-columns: 1fr; } }
    .file-row { margin-top: 4px; }
    .actions-wrap { flex-wrap: wrap; gap: 8px; }
    .error-banner { background: #fee2e2; color: #b91c1c; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px; font-size: 13px; }
  `],
})
export class ExpenseDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ExpenseService);
  private readonly auth = inject(AuthService);
  private readonly dialogRef = inject(MatDialogRef<ExpenseDialogComponent, ExpenseDto>);
  readonly data = inject<ExpenseDialogData>(MAT_DIALOG_DATA);

  readonly currency = this.auth.currency;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly selectedFile = signal<File | null>(null);

  readonly form = this.fb.nonNullable.group({
    title: [this.data.existing?.title ?? '', [Validators.required]],
    merchant: [this.data.existing?.merchant ?? '', [Validators.required]],
    categoryId: [this.data.existing?.categoryId ?? (this.data.categories[0]?.id ?? 0), [Validators.required, Validators.min(1)]],
    amount: [this.data.existing?.amount ?? 0, [Validators.required, Validators.min(0.01)]],
    expenseDate: [
      this.data.existing ? this.data.existing.expenseDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
      [Validators.required],
    ],
    description: [this.data.existing?.description ?? ''],
  });

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  // Build multipart FormData and save as Draft or Submit immediately
  save(submitNow: boolean): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();
    const formData = new FormData();
    formData.append('title', raw.title);
    formData.append('merchant', raw.merchant);
    formData.append('categoryId', raw.categoryId.toString());
    formData.append('amount', raw.amount.toString());
    formData.append('expenseDate', raw.expenseDate);
    formData.append('description', raw.description);
    formData.append('submitNow', submitNow.toString());

    const file = this.selectedFile();
    if (file) {
      formData.append('receipt', file);
    }

    const req$ = this.data.existing
      ? this.service.update(this.data.existing.id, formData)
      : this.service.create(formData);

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
