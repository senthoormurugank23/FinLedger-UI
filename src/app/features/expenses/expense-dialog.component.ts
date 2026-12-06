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
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { extractApiError } from '../../core/models/api-result.model';
import { CategoryDto, ExpenseDto } from '../../core/models/expense.models';
import { AuthService } from '../../core/services/auth.service';
import { ExpenseService } from '../../core/services/expense.service';
import { AlertService } from '../../core/services/alert.service';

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
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>{{ data.existing ? 'edit_note' : 'add_circle_outline' }}</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ data.existing ? 'Edit Expense' : 'Record New Expense' }}</h2>
        <span class="dialog-sub">Enter expense details and attach receipt</span>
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
          <mat-label>Expense Title</mat-label>
          <input matInput formControlName="title" placeholder="Client Lunch / Flight to Mumbai" maxlength="150" />
          <mat-icon matPrefix class="form-prefix-icon">title</mat-icon>
          @if (form.controls.title.hasError('required')) {
            <mat-error>Expense title is required.</mat-error>
          } @else if (form.controls.title.hasError('minlength')) {
            <mat-error>At least 2 characters.</mat-error>
          }
        </mat-form-field>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Merchant / Vendor</mat-label>
            <input matInput formControlName="merchant" placeholder="IndiGo / Uber / AWS" maxlength="150" />
            <mat-icon matPrefix class="form-prefix-icon">storefront</mat-icon>
            @if (form.controls.merchant.hasError('required')) {
              <mat-error>Merchant is required.</mat-error>
            } @else if (form.controls.merchant.hasError('minlength')) {
              <mat-error>At least 2 characters.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Category</mat-label>
            <mat-select formControlName="categoryId">
              @for (c of data.categories; track c.id) {
                <mat-option [value]="c.id">{{ c.name }}</mat-option>
              }
            </mat-select>
            <mat-icon matPrefix class="form-prefix-icon">category</mat-icon>
          </mat-form-field>
        </div>

        @if (selectedCategory(); as cat) {
          <div class="limit-info">
            <mat-icon class="limit-icon">info</mat-icon>
            @if (cat.maxAmount !== null && cat.maxAmount !== undefined) {
              <span>Category Max Limit: <strong>{{ cat.maxAmount | currency: currency() }}</strong></span>
            } @else {
              <span>Category Max Limit: <strong>No limit configured</strong></span>
            }
          </div>
        }

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Amount ({{ currency() }})</mat-label>
            <input matInput type="number" formControlName="amount" min="0.01" step="0.01" />
            <mat-icon matPrefix class="form-prefix-icon">payments</mat-icon>
            @if (form.controls.amount.hasError('required') || form.controls.amount.hasError('min')) {
              <mat-error>Amount must be greater than 0.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Expense Date</mat-label>
            <input matInput [matDatepicker]="picker" [max]="maxDate" formControlName="expenseDate" />
            <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
            <mat-icon matPrefix class="form-prefix-icon">event</mat-icon>
          </mat-form-field>
        </div>

        @if (isOverLimit()) {
          <div class="over-limit-banner">
            <mat-icon class="warn-icon">warning</mat-icon>
            <div>
              <strong>Amount exceeds category limit!</strong>
              <div>Provide justification (min 10 characters). Manager may approve or escalate to Finance.</div>
            </div>
          </div>
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Justification for Exceeding Limit *</mat-label>
            <textarea matInput formControlName="overLimitReason" rows="2" placeholder="Explain why this expense exceeds the limit..."></textarea>
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Notes / Description (Optional)</mat-label>
          <textarea matInput formControlName="description" rows="2" placeholder="Purpose or context for this expense"></textarea>
        </mat-form-field>

        <div class="file-row">
          <button
            mat-stroked-button
            type="button"
            (click)="fileInput.click()"
            class="attach-btn"
            matTooltip="Attach PDF receipt or receipt image (JPEG/PNG)"
            matTooltipPosition="above"
          >
            <mat-icon>attach_file</mat-icon>
            <span>{{ selectedFile()?.name || data.existing?.receiptFileName || 'Attach Receipt (PDF / Image)' }}</span>
          </button>
          <input #fileInput type="file" hidden accept=".pdf,.jpg,.jpeg,.png" (change)="onFileSelected($event)" />
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="actions-wrap">
      <button mat-button mat-dialog-close [disabled]="saving()" matTooltip="Close dialog without saving">Cancel</button>
      <button
        mat-stroked-button
        color="primary"
        [disabled]="!canSave() || saving()"
        (click)="save(false)"
        matTooltip="Save as Draft to edit or submit later"
        matTooltipPosition="above"
      >
        <span class="btn-inner">
          @if (savingAction() === 'draft') {
            <mat-spinner diameter="18" class="btn-spinner" />
            <span>Saving...</span>
          } @else {
            <mat-icon>save</mat-icon>
            <span>Save Draft</span>
          }
        </span>
      </button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="!canSave() || saving()"
        (click)="save(true)"
        matTooltip="Submit expense immediately for manager review"
        matTooltipPosition="above"
        class="submit-dialog-btn"
      >
        <span class="btn-inner">
          @if (savingAction() === 'submit') {
            <mat-spinner diameter="18" class="btn-spinner" />
            <span>Submitting...</span>
          } @else {
            <mat-icon>send</mat-icon>
            <span>Submit</span>
          }
        </span>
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
      gap: 4px;
      padding-top: 6px;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 560px) {
      .two-col {
        grid-template-columns: 1fr;
        gap: 4px;
      }
    }
    .full-width {
      width: 100%;
    }
    .form-prefix-icon {
      color: #7c3aed;
      margin-right: 6px;
    }
    .limit-info {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: #5b21b6;
      background: #ede9fe;
      padding: 8px 12px;
      border-radius: 8px;
      margin-bottom: 8px;
      border: 1px solid #ddd6fe;
    }
    .limit-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #7c3aed;
    }
    .over-limit-banner {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      background: #fef3c7;
      color: #92400e;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 12px;
      margin-bottom: 8px;
      border: 1px solid #fde68a;
    }
    .warn-icon {
      color: #d97706;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }
    .file-row {
      margin-top: 4px;
    }
    .attach-btn {
      border-radius: 8px !important;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .actions-wrap {
      padding: 16px 24px !important;
      gap: 8px;
      border-top: 1px solid #f1f5f9;
    }
    .submit-dialog-btn {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .btn-inner {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-spinner {
      display: inline-block;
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
export class ExpenseDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ExpenseService);
  private readonly auth = inject(AuthService);
  private readonly dialogRef = inject(MatDialogRef<ExpenseDialogComponent, ExpenseDto>);
  readonly data = inject<ExpenseDialogData>(MAT_DIALOG_DATA);

  readonly maxDate = new Date();
  readonly currency = this.auth.currency;
  readonly saving = signal(false);
  readonly savingAction = signal<'draft' | 'submit' | null>(null);
  readonly error = signal('');
  readonly selectedFile = signal<File | null>(null);

  readonly form = this.fb.nonNullable.group({
    title: [this.data.existing?.title ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    merchant: [this.data.existing?.merchant ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    categoryId: [this.data.existing?.categoryId ?? (this.data.categories[0]?.id ?? 0), [Validators.required, Validators.min(1)]],
    amount: [this.data.existing?.amount ?? 0, [Validators.required, Validators.min(0.01)]],
    expenseDate: [
      this.data.existing ? new Date(this.data.existing.expenseDate) : new Date(),
      [Validators.required],
    ],
    overLimitReason: [this.data.existing?.overLimitReason ?? '', [Validators.maxLength(500)]],
    description: [this.data.existing?.description ?? '', [Validators.maxLength(500)]],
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

  // Construct multipart payload and persist expense with validation checks
  save(submitNow: boolean): void {
    if (!this.canSave()) return;
    this.saving.set(true);
    this.savingAction.set(submitNow ? 'submit' : 'draft');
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
          const failure = res.failures[0] ?? 'Save failed.';
          this.error.set(failure);
          AlertService.alert('Expense Save Failed', failure, 'error');
          this.saving.set(false);
          this.savingAction.set(null);
        }
      },
      error: (err: HttpErrorResponse) => {
        const message = extractApiError(err, 'Save failed.');
        this.error.set(message);
        AlertService.alert('Expense Save Error', message, 'error');
        this.saving.set(false);
        this.savingAction.set(null);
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
