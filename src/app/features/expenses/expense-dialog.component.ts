import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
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
  providers: [provideNativeDateAdapter()],
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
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

        @if (selectedCategory(); as cat) {
          <div class="limit-info">
            <mat-icon>info</mat-icon>
            @if (cat.maxAmount !== null && cat.maxAmount !== undefined) {
              <span>Category Max Limit: <strong>{{ cat.maxAmount | currency: currency() }}</strong></span>
            } @else {
              <span>Category Max Limit: <strong>No limit set</strong> (set in Categories)</span>
            }
          </div>
        }

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Amount ({{ currency() }})</mat-label>
            <input matInput type="number" formControlName="amount" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Expense Date</mat-label>
            <input matInput [matDatepicker]="picker" [max]="maxDate" formControlName="expenseDate" />
            <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
          </mat-form-field>
        </div>

        @if (isOverLimit()) {
          <div class="over-limit-banner">
            Amount exceeds category limit. Please provide a valid justification (min 10 chars)—Manager may approve or escalate to Finance.
          </div>
          <mat-form-field appearance="outline">
            <mat-label>Reason for Exceeding Limit *</mat-label>
            <textarea matInput formControlName="overLimitReason" rows="2" placeholder="Explain why this expense exceeds the category limit"></textarea>
          </mat-form-field>
        }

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
      <button mat-stroked-button color="primary" [disabled]="!canSave() || saving()" (click)="save(false)">
        Save Draft
      </button>
      <button mat-flat-button color="primary" [disabled]="!canSave() || saving()" (click)="save(true)">
        Submit
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 600px) { .two-col { grid-template-columns: 1fr; } }
    .limit-info { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #0369a1; background: #e0f2fe; padding: 6px 10px; border-radius: 6px; }
    .limit-info mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .over-limit-banner { background: #fef3c7; color: #92400e; padding: 8px 10px; border-radius: 6px; font-size: 12px; }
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

  readonly maxDate = new Date();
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
      this.data.existing ? new Date(this.data.existing.expenseDate) : new Date(),
      [Validators.required],
    ],
    overLimitReason: [this.data.existing?.overLimitReason ?? ''],
    description: [this.data.existing?.description ?? ''],
  });

  private readonly formValues = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  readonly selectedCategory = computed(() => {
    const catId = this.formValues().categoryId ?? this.form.controls.categoryId.value;
    return this.data.categories.find((c) => c.id === catId) ?? null;
  });

  readonly isOverLimit = computed(() => {
    const max = this.selectedCategory()?.maxAmount;
    const amount = Number(this.formValues().amount ?? 0);
    return max !== null && max !== undefined && amount > Number(max);
  });

  canSave(): boolean {
    if (this.form.invalid) return false;
    if (this.isOverLimit()) {
      return (this.form.controls.overLimitReason.value?.trim().length ?? 0) >= 10;
    }
    return true;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  // Build multipart FormData and save as Draft or Submit immediately
  save(submitNow: boolean): void {
    if (!this.canSave()) return;
    this.saving.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();
    const formData = new FormData();
    formData.append('title', raw.title);
    formData.append('merchant', raw.merchant);
    formData.append('categoryId', raw.categoryId.toString());
    formData.append('amount', raw.amount.toString());
    formData.append('expenseDate', this.formatLocalDate(raw.expenseDate));
    formData.append('overLimitReason', raw.overLimitReason);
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

  private formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
