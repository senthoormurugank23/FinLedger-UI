import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthResponse } from '../../core/models/auth.models';
import { AlertService } from '../../core/services/alert.service';

@Component({
  selector: 'app-account-details-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="dialog-header">
      <div class="header-icon-box">
        <mat-icon>business_center</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">Account &amp; Workspace Details</h2>
        <p class="dialog-subtitle">Overview of your authenticated profile and company workspace</p>
      </div>
    </div>

    <mat-dialog-content class="dialog-content">
      <!-- User Profile Section -->
      <div class="detail-card">
        <div class="card-header">
          <div class="avatar-circle">{{ getInitials(data.fullName) }}</div>
          <div class="card-titles">
            <div class="title-row">
              <span class="card-name">{{ data.fullName }}</span>
              <span class="role-badge">{{ data.role }}</span>
            </div>
            <span class="card-email">{{ data.email }}</span>
          </div>
        </div>

        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">User ID</span>
            <div class="copyable-value">
              <span class="info-val mono">#{{ data.userId }}</span>
              <button
                mat-icon-button
                class="copy-btn"
                (click)="copyText(data.userId.toString(), 'User ID')"
                matTooltip="Copy User ID"
                matTooltipPosition="above"
              >
                <mat-icon class="copy-icon">content_copy</mat-icon>
              </button>
            </div>
          </div>

          <div class="info-item">
            <span class="info-label">Account Status</span>
            <span class="status-active">
              <span class="dot"></span>
              Active
            </span>
          </div>
        </div>
      </div>

      <!-- Company Workspace Section -->
      <div class="detail-card workspace-card">
        <div class="card-header">
          <div class="workspace-icon-box">
            <mat-icon>corporate_fare</mat-icon>
          </div>
          <div class="card-titles">
            <div class="title-row">
              <span class="card-name">{{ data.tenantName }}</span>
              <span class="tenant-badge">Workspace</span>
            </div>
            <span class="card-sub">Multi-Tenant PostgreSQL Partitioned</span>
          </div>
        </div>

        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">Tenant ID</span>
            <div class="copyable-value">
              <span class="info-val mono">#{{ data.tenantId }}</span>
              <button
                mat-icon-button
                class="copy-btn"
                (click)="copyText(data.tenantId.toString(), 'Tenant ID')"
                matTooltip="Copy Tenant ID"
                matTooltipPosition="above"
              >
                <mat-icon class="copy-icon">content_copy</mat-icon>
              </button>
            </div>
          </div>

          <div class="info-item">
            <span class="info-label">Operating Currency</span>
            <span class="info-val currency-val">{{ data.currency }}</span>
          </div>

          <div class="info-item">
            <span class="info-label">Country</span>
            <span class="info-val">{{ data.countryCode || 'IN' }}</span>
          </div>

          <div class="info-item">
            <span class="info-label">Isolation Level</span>
            <span class="info-val tag-isolation">Tenant Level Filter</span>
          </div>
        </div>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button
        mat-flat-button
        color="primary"
        (click)="dialogRef.close()"
        matTooltip="Close details window"
        matTooltipPosition="above"
        class="close-btn"
      >
        Close
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 22px 24px 16px;
      border-bottom: 1px solid #ede9fe;
      background: linear-gradient(135deg, #fdfcff 0%, #f5f3ff 100%);
    }
    .header-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, #7c3aed, #6d28d9);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25);
    }
    .dialog-title {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #1e1b4b;
      line-height: 1.25;
    }
    .dialog-subtitle {
      margin: 4px 0 0;
      font-size: 13px;
      color: #64748b;
    }
    .dialog-content {
      padding: 20px 24px !important;
      display: flex;
      flex-direction: column;
      gap: 18px;
      max-height: 75vh;
    }
    .detail-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 16px 18px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
      transition: border-color 0.2s;
    }
    .workspace-card {
      border-color: #ddd6fe;
      background: linear-gradient(180deg, #ffffff 0%, #faf5ff 100%);
    }
    .card-header {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid #f1f5f9;
    }
    .avatar-circle {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 15px;
      letter-spacing: 0.5px;
    }
    .workspace-icon-box {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: #ede9fe;
      color: #6d28d9;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card-titles {
      flex: 1;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .card-name {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }
    .card-email {
      font-size: 12.5px;
      color: #64748b;
      margin-top: 2px;
      display: block;
    }
    .card-sub {
      font-size: 12px;
      color: #7c3aed;
      font-weight: 500;
    }
    .role-badge {
      font-size: 11px;
      font-weight: 700;
      background: #ede9fe;
      color: #5b21b6;
      padding: 3px 8px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .tenant-badge {
      font-size: 11px;
      font-weight: 700;
      background: #e0e7ff;
      color: #3730a3;
      padding: 3px 8px;
      border-radius: 999px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px 16px;
    }
    .info-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .info-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      color: #94a3b8;
    }
    .info-val {
      font-size: 13.5px;
      font-weight: 600;
      color: #1e293b;
    }
    .mono {
      font-family: monospace;
      color: #6d28d9;
    }
    .currency-val {
      color: #059669;
      font-weight: 700;
    }
    .tag-isolation {
      font-size: 12px;
      color: #475569;
    }
    .copyable-value {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .copy-btn {
      width: 24px;
      height: 24px;
      line-height: 24px;
      padding: 0;
    }
    .copy-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
      color: #7c3aed;
    }
    .status-active {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      color: #16a34a;
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: #16a34a;
    }
    .dialog-actions {
      padding: 12px 24px 18px !important;
      border-top: 1px solid #f1f5f9;
    }
    .close-btn {
      min-width: 90px;
      height: 38px;
    }
  `],
})
export class AccountDetailsDialogComponent {
  readonly dialogRef = inject(MatDialogRef<AccountDetailsDialogComponent>);
  readonly data = inject<AuthResponse>(MAT_DIALOG_DATA);

  // Compute uppercase initials for profile circle
  getInitials(name?: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    return (parts[0]?.[0] || 'U') + (parts[1]?.[0] || '');
  }

  // Copy text value to system clipboard and display toast
  copyText(val: string, label: string): void {
    navigator.clipboard?.writeText(val);
    AlertService.toast(`${label} copied to clipboard!`);
  }
}
