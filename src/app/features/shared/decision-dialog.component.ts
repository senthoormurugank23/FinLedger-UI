import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

export interface DecisionDialogData {
  title: string;
  confirmLabel: string;
  requireComment: boolean;
  color: 'primary' | 'warn';
}

@Component({
  selector: 'app-decision-dialog',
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
      <div class="header-icon-box" [class.warn-box]="data.color === 'warn'">
        <mat-icon>{{ data.color === 'warn' ? 'cancel' : 'check_circle' }}</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ data.title }}</h2>
        <span class="dialog-sub">Record workflow decision</span>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>{{ data.requireComment ? 'Mandatory Reason (min 5 chars)' : 'Optional Comment / Note' }}</mat-label>
          <textarea matInput formControlName="comment" rows="3" placeholder="Provide context for this decision..."></textarea>
          <mat-icon matPrefix class="form-prefix-icon">comment</mat-icon>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close matTooltip="Cancel decision">Cancel</button>
      <button
        mat-flat-button
        [color]="data.color"
        [disabled]="form.invalid"
        (click)="confirm()"
        [matTooltip]="'Confirm: ' + data.confirmLabel"
        matTooltipPosition="above"
      >
        <mat-icon>{{ data.color === 'warn' ? 'block' : 'done' }}</mat-icon>
        {{ data.confirmLabel }}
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
    .warn-box {
      background: #fee2e2 !important;
      color: #dc2626 !important;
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
      padding-top: 6px;
      min-width: 300px;
      display: flex;
      flex-direction: column;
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
  `],
})
export class DecisionDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<DecisionDialogComponent, string>);
  readonly data = inject<DecisionDialogData>(MAT_DIALOG_DATA);

  readonly form = this.fb.nonNullable.group({
    comment: ['', this.data.requireComment ? [Validators.required, Validators.minLength(5)] : []],
  });

  // Complete decision and pass trimmed comment back to caller
  confirm(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.controls.comment.value.trim());
  }
}
