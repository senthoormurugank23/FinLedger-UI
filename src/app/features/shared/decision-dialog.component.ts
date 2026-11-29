import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface DecisionDialogData {
  title: string;
  confirmLabel: string;
  requireComment: boolean;
  color: 'primary' | 'warn';
}

@Component({
  selector: 'app-decision-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>{{ data.requireComment ? 'Reason (required)' : 'Comment (optional)' }}</mat-label>
          <textarea matInput formControlName="comment" rows="3"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button [color]="data.color" [disabled]="form.invalid" (click)="confirm()">
        {{ data.confirmLabel }}
      </button>
    </mat-dialog-actions>
  `,
  styles: ['.dialog-form { padding-top: 8px; min-width: 280px; display: flex; flex-direction: column; }'],
})
export class DecisionDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<DecisionDialogComponent, string>);
  readonly data = inject<DecisionDialogData>(MAT_DIALOG_DATA);

  readonly form = this.fb.nonNullable.group({
    comment: ['', this.data.requireComment ? [Validators.required, Validators.minLength(5)] : []],
  });

  confirm(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.controls.comment.value.trim());
  }
}
