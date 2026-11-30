import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuditLogDto } from '../../core/models/approval.models';
import { ApprovalService } from '../../core/services/approval.service';

export interface AuditTimelineDialogData {
  expenseId: number;
  title: string;
}

@Component({
  selector: 'app-audit-timeline-dialog',
  standalone: true,
  imports: [
    DatePipe,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>history</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">Audit Trail</h2>
        <span class="dialog-sub">{{ data.title }}</span>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      @if (loading()) {
        <div class="center-box">
          <mat-spinner diameter="32"></mat-spinner>
        </div>
      } @else if (logs().length === 0) {
        <div class="empty-state">
          <mat-icon class="empty-icon">hourglass_empty</mat-icon>
          <p>No workflow history recorded yet (still in Draft state).</p>
        </div>
      } @else {
        <div class="timeline">
          @for (log of logs(); track log.id) {
            <div class="timeline-item">
              <div class="dot"></div>
              <div class="content">
                <div class="action-row">
                  <span class="action-tag">{{ log.action }}</span>
                  <span class="time">{{ log.timestampUtc | date: 'medium' }}</span>
                </div>
                <div class="actor">Performed by: <strong>{{ log.actorName }}</strong></div>
                @if (log.comment) {
                  <div class="comment">"{{ log.comment }}"</div>
                }
              </div>
            </div>
          }
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button mat-dialog-close matTooltip="Close audit trail">Close</button>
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
      min-width: 320px;
    }
    .center-box {
      display: flex;
      justify-content: center;
      padding: 32px;
    }
    .empty-state {
      text-align: center;
      color: #64748b;
      padding: 24px 12px;
    }
    .empty-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      color: #94a3b8;
      margin-bottom: 8px;
    }
    .timeline {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 12px 4px;
      border-left: 2px solid #ddd6fe;
      margin-left: 10px;
    }
    .timeline-item {
      position: relative;
      padding-left: 20px;
    }
    .dot {
      position: absolute;
      left: -7px;
      top: 4px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #7c3aed;
      box-shadow: 0 0 0 3px #ede9fe;
    }
    .action-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      align-items: center;
    }
    .action-tag {
      font-weight: 700;
      color: #5b21b6;
      background: #ede9fe;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 12px;
    }
    .time {
      font-size: 12px;
      color: #94a3b8;
    }
    .actor {
      font-size: 13px;
      color: #475569;
      margin-top: 4px;
    }
    .comment {
      margin-top: 6px;
      font-size: 13px;
      background: #f8fafc;
      border-left: 3px solid #7c3aed;
      padding: 6px 10px;
      border-radius: 0 6px 6px 0;
      color: #334155;
      font-style: italic;
    }
    .dialog-actions {
      padding: 16px 24px !important;
      border-top: 1px solid #f1f5f9;
    }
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
