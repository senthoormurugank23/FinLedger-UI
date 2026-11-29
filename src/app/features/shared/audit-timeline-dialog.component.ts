import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuditLogDto } from '../../core/models/approval.models';
import { ApprovalService } from '../../core/services/approval.service';

export interface AuditTimelineDialogData {
  expenseId: number;
  title: string;
}

@Component({
  selector: 'app-audit-timeline-dialog',
  standalone: true,
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <h2 mat-dialog-title>Audit Timeline — {{ data.title }}</h2>
    <mat-dialog-content>
      @if (loading()) {
        <div class="center-box"><mat-spinner diameter="32"></mat-spinner></div>
      } @else if (logs().length === 0) {
        <p class="empty-note">No workflow history recorded yet (still in Draft).</p>
      } @else {
        <div class="timeline">
          @for (log of logs(); track log.id) {
            <div class="timeline-item">
              <div class="dot"></div>
              <div class="content">
                <div class="action-row">
                  <strong>{{ log.action }}</strong>
                  <span class="time">{{ log.timestampUtc | date: 'medium' }}</span>
                </div>
                <div class="actor">By {{ log.actorName }}</div>
                @if (log.comment) {
                  <div class="comment">"{{ log.comment }}"</div>
                }
              </div>
            </div>
          }
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .center-box { display: flex; justify-content: center; padding: 24px; }
    .empty-note { color: #64748b; padding: 12px 0; }
    .timeline { display: flex; flex-direction: column; gap: 14px; padding: 8px 4px; border-left: 2px solid #cbd5e1; margin-left: 8px; }
    .timeline-item { position: relative; padding-left: 16px; }
    .dot { position: absolute; left: -7px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: #1d4ed8; }
    .action-row { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .time { font-size: 12px; color: #64748b; }
    .actor { font-size: 13px; color: #475569; }
    .comment { margin-top: 4px; font-size: 13px; background: #f1f5f9; padding: 6px 8px; border-radius: 6px; }
  `],
})
export class AuditTimelineDialogComponent implements OnInit {
  private readonly service = inject(ApprovalService);
  readonly data = inject<AuditTimelineDialogData>(MAT_DIALOG_DATA);

  readonly loading = signal(true);
  readonly logs = signal<AuditLogDto[]>([]);

  ngOnInit(): void {
    this.service.getAuditLogs(this.data.expenseId).subscribe({
      next: (res) => {
        if (res.isSuccess && res.value) {
          this.logs.set(res.value);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
