import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DashboardSummaryDto } from '../../core/models/dashboard.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { AlertService } from '../../core/services/alert.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="dashboard-wrap">
      <!-- Welcome & Header Banner -->
      <div class="header-banner">
        <div class="header-left">
          <div class="greeting-row">
            <h2>Welcome back, {{ user()?.fullName }} 👋</h2>
            <span class="role-pill">{{ user()?.role }}</span>
          </div>
          <p class="subtitle">
            Workspace: <strong>{{ user()?.tenantName }}</strong> · Default Currency: <strong>{{ user()?.currency }}</strong>
          </p>
        </div>

        @if (canExport) {
          <button
            mat-flat-button
            color="primary"
            (click)="downloadCsv()"
            class="export-btn"
            matTooltip="Export all workspace expenses to CSV file"
            matTooltipPosition="above"
          >
            <mat-icon>file_download</mat-icon>
            Export CSV
          </button>
        }
      </div>

      <!-- KPI Metrics Grid -->
      @if (summary(); as s) {
        <div class="kpi-grid">
          <!-- Approved Spend -->
          <mat-card class="kpi-card violet-card">
            <div class="kpi-content">
              <div>
                <span class="kpi-label">Approved Spend</span>
                <div class="kpi-value violet-text">{{ s.approvedSpend | currency: s.currency }}</div>
              </div>
              <div class="kpi-icon-circle violet-bg">
                <mat-icon>verified</mat-icon>
              </div>
            </div>
          </mat-card>

          <!-- Reimbursed Spend -->
          <mat-card class="kpi-card green-card">
            <div class="kpi-content">
              <div>
                <span class="kpi-label">Reimbursed Spend</span>
                <div class="kpi-value green-text">{{ s.reimbursedSpend | currency: s.currency }}</div>
              </div>
              <div class="kpi-icon-circle green-bg">
                <mat-icon>paid</mat-icon>
              </div>
            </div>
          </mat-card>

          <!-- Pending Queue -->
          <mat-card class="kpi-card amber-card">
            <div class="kpi-content">
              <div>
                <span class="kpi-label">Pending Approval</span>
                <div class="kpi-value amber-text">{{ s.pendingApprovalsCount }}</div>
              </div>
              <div class="kpi-icon-circle amber-bg">
                <mat-icon>pending_actions</mat-icon>
              </div>
            </div>
          </mat-card>

          <!-- Total Expenses -->
          <mat-card class="kpi-card indigo-card">
            <div class="kpi-content">
              <div>
                <span class="kpi-label">Total Expenses</span>
                <div class="kpi-value indigo-text">{{ s.totalExpensesCount }}</div>
              </div>
              <div class="kpi-icon-circle indigo-bg">
                <mat-icon>receipt_long</mat-icon>
              </div>
            </div>
          </mat-card>
        </div>

        <!-- Visual Analytics Grid -->
        <div class="charts-grid">
          <!-- Spend by Category -->
          <mat-card class="chart-card">
            <div class="chart-header">
              <mat-icon color="primary" class="chart-title-icon">pie_chart</mat-icon>
              <h3>Spend by Category</h3>
            </div>
            @if (s.spendByCategory.length === 0) {
              <div class="empty-state">
                <mat-icon class="empty-icon">inbox</mat-icon>
                <p>No approved expenses yet for categories.</p>
              </div>
            } @else {
              <div class="bars-list">
                @for (item of s.spendByCategory; track item.categoryName) {
                  <div class="bar-row">
                    <div class="bar-meta">
                      <span class="bar-label">{{ item.categoryName }} ({{ item.count }} items)</span>
                      <strong class="bar-amount">{{ item.totalAmount | currency: s.currency }}</strong>
                    </div>
                    <div class="progress-wrap">
                      <mat-progress-bar mode="determinate" [value]="percent(item.totalAmount, maxCategorySpend())"></mat-progress-bar>
                    </div>
                  </div>
                }
              </div>
            }
          </mat-card>

          <!-- Monthly Spend -->
          <mat-card class="chart-card">
            <div class="chart-header">
              <mat-icon color="primary" class="chart-title-icon">bar_chart</mat-icon>
              <h3>Monthly Spend (Last 6 Months)</h3>
            </div>
            @if (s.monthlySpend.length === 0) {
              <div class="empty-state">
                <mat-icon class="empty-icon">calendar_today</mat-icon>
                <p>No monthly spend recorded yet.</p>
              </div>
            } @else {
              <div class="bars-list">
                @for (m of s.monthlySpend; track m.monthLabel) {
                  <div class="bar-row">
                    <div class="bar-meta">
                      <span class="bar-label">{{ m.monthLabel }} ({{ m.count }} items)</span>
                      <strong class="bar-amount">{{ m.totalAmount | currency: s.currency }}</strong>
                    </div>
                    <div class="progress-wrap">
                      <mat-progress-bar mode="determinate" [value]="percent(m.totalAmount, maxMonthlySpend())"></mat-progress-bar>
                    </div>
                  </div>
                }
              </div>
            }
          </mat-card>
        </div>
      }

      <!-- Quick Navigation Cards -->
      <div class="section-header">
        <mat-icon color="primary">apps</mat-icon>
        <h3 class="section-title">Quick Actions &amp; Navigation</h3>
      </div>

      <div class="cards-grid">
        @for (page of user()?.pages ?? []; track page.code) {
          @if (page.code !== 'DASHBOARD') {
            <mat-card class="nav-card">
              <mat-card-header>
                <div mat-card-avatar class="nav-icon-circle">
                  <mat-icon>{{ page.icon }}</mat-icon>
                </div>
                <mat-card-title class="nav-title">{{ page.name }}</mat-card-title>
                <mat-card-subtitle class="nav-sub">Controls: {{ page.controls.join(', ') }}</mat-card-subtitle>
              </mat-card-header>
              <mat-card-actions align="end" class="nav-actions">
                <a
                  mat-flat-button
                  color="primary"
                  [routerLink]="page.route"
                  [matTooltip]="'Navigate to ' + page.name"
                  matTooltipPosition="above"
                  class="open-btn"
                >
                  <span>Open</span>
                  <mat-icon>arrow_forward</mat-icon>
                </a>
              </mat-card-actions>
            </mat-card>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .dashboard-wrap {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .header-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      background: #ffffff;
      padding: 20px 24px;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    }
    .greeting-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
    }
    .role-pill {
      background: #ede9fe;
      color: #6d28d9;
      font-size: 12px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid #ddd6fe;
    }
    .subtitle {
      margin: 6px 0 0;
      color: #64748b;
      font-size: 14px;
    }
    .export-btn {
      height: 42px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
    }
    .kpi-card {
      padding: 20px;
      border-radius: 16px !important;
      position: relative;
      overflow: hidden;
    }
    .kpi-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .kpi-label {
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .kpi-value {
      font-size: 26px;
      font-weight: 800;
      margin-top: 6px;
      letter-spacing: -0.5px;
    }
    .kpi-icon-circle {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .violet-card { border-left: 4px solid #7c3aed !important; }
    .violet-text { color: #6d28d9; }
    .violet-bg { background: #ede9fe; color: #7c3aed; }
    .green-card { border-left: 4px solid #10b981 !important; }
    .green-text { color: #047857; }
    .green-bg { background: #d1fae5; color: #059669; }
    .amber-card { border-left: 4px solid #f59e0b !important; }
    .amber-text { color: #b45309; }
    .amber-bg { background: #fef3c7; color: #d97706; }
    .indigo-card { border-left: 4px solid #6366f1 !important; }
    .indigo-text { color: #4338ca; }
    .indigo-bg { background: #e0e7ff; color: #4f46e5; }

    .charts-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    @media (max-width: 820px) {
      .charts-grid {
        grid-template-columns: 1fr;
      }
    }
    .chart-card {
      padding: 20px;
      border-radius: 16px !important;
    }
    .chart-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }
    .chart-header h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: #1e293b;
    }
    .chart-title-icon {
      color: #7c3aed;
    }
    .bars-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .bar-meta {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      margin-bottom: 6px;
    }
    .bar-label {
      color: #475569;
      font-weight: 500;
    }
    .bar-amount {
      color: #0f172a;
      font-weight: 700;
    }
    .progress-wrap {
      border-radius: 999px;
      overflow: hidden;
      height: 8px;
    }
    .empty-state {
      text-align: center;
      padding: 30px 10px;
      color: #94a3b8;
    }
    .empty-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      margin-bottom: 6px;
    }
    .section-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 4px;
    }
    .section-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: #1e293b;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 16px;
    }
    .nav-card {
      border-radius: 14px !important;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
      cursor: pointer;
    }
    .nav-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 18px rgba(109, 40, 217, 0.12) !important;
      border-color: #ddd6fe !important;
    }
    .nav-icon-circle {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: #ede9fe;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .nav-icon-circle mat-icon {
      color: #7c3aed;
    }
    .nav-title {
      font-size: 16px;
      font-weight: 700;
      color: #1e293b;
    }
    .nav-sub {
      font-size: 12px;
      color: #64748b;
    }
    .nav-actions {
      padding: 8px 16px 14px;
    }
    .open-btn {
      border-radius: 8px !important;
      display: flex;
      align-items: center;
      gap: 4px;
    }
  `],
})
export class DashboardComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);

  readonly user = this.auth.currentUser;
  readonly canExport = this.auth.hasControl('DASHBOARD', 'EXPORT');
  readonly summary = signal<DashboardSummaryDto | null>(null);

  readonly maxCategorySpend = computed(() =>
    Math.max(1, ...(this.summary()?.spendByCategory.map((c) => c.totalAmount) ?? [1]))
  );

  readonly maxMonthlySpend = computed(() =>
    Math.max(1, ...(this.summary()?.monthlySpend.map((m) => m.totalAmount) ?? [1]))
  );

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe((res) => res.value && this.summary.set(res.value));
  }

  percent(value: number, max: number): number {
    return Math.min(100, Math.round((value / max) * 100));
  }

  // Request CSV report and trigger download with SweetAlert confirmation
  downloadCsv(): void {
    AlertService.confirm('Export Expense Report', 'Do you want to download the workspace expenses CSV report?', 'Export CSV', 'Cancel').then((ok) => {
      if (!ok) return;
      this.dashboardService.exportCsv().subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `finledger-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
          anchor.click();
          URL.revokeObjectURL(url);
          AlertService.toast('Expense report exported successfully!');
        },
        error: () => AlertService.alert('Export Failed', 'Unable to generate expense CSV export.', 'error'),
      });
    });
  }
}
