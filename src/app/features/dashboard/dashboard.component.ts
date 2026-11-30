import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { DashboardSummaryDto } from '../../core/models/dashboard.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressBarModule, MatSnackBarModule],
  template: `
    <div class="header-row">
      <div>
        <h2>Welcome, {{ user()?.fullName }}</h2>
        <p class="subtitle">
          {{ user()?.tenantName }} · <strong>{{ user()?.role }}</strong> · Currency: <strong>{{ user()?.currency }}</strong>
        </p>
      </div>
      @if (canExport) {
        <button mat-flat-button color="primary" (click)="downloadCsv()">
          <mat-icon>download</mat-icon>
          Export CSV
        </button>
      }
    </div>

    @if (summary(); as s) {
      <div class="kpi-grid">
        <mat-card class="kpi-card">
          <div class="kpi-label">Approved Spend</div>
          <div class="kpi-value">{{ s.approvedSpend | currency: s.currency }}</div>
        </mat-card>
        <mat-card class="kpi-card">
          <div class="kpi-label">Reimbursed</div>
          <div class="kpi-value green">{{ s.reimbursedSpend | currency: s.currency }}</div>
        </mat-card>
        <mat-card class="kpi-card">
          <div class="kpi-label">Pending Queue</div>
          <div class="kpi-value amber">{{ s.pendingApprovalsCount }}</div>
        </mat-card>
        <mat-card class="kpi-card">
          <div class="kpi-label">Total Expenses</div>
          <div class="kpi-value">{{ s.totalExpensesCount }}</div>
        </mat-card>
      </div>

      <div class="charts-grid">
        <mat-card class="chart-card">
          <h3>Spend by Category</h3>
          @if (s.spendByCategory.length === 0) {
            <p class="empty-note">No approved expenses yet.</p>
          } @else {
            <div class="bars-list">
              @for (item of s.spendByCategory; track item.categoryName) {
                <div class="bar-row">
                  <div class="bar-meta">
                    <span>{{ item.categoryName }} ({{ item.count }})</span>
                    <strong>{{ item.totalAmount | currency: s.currency }}</strong>
                  </div>
                  <mat-progress-bar mode="determinate" [value]="percent(item.totalAmount, maxCategorySpend())"></mat-progress-bar>
                </div>
              }
            </div>
          }
        </mat-card>

        <mat-card class="chart-card">
          <h3>Monthly Spend (Last 6 Months)</h3>
          @if (s.monthlySpend.length === 0) {
            <p class="empty-note">No monthly data yet.</p>
          } @else {
            <div class="bars-list">
              @for (m of s.monthlySpend; track m.monthLabel) {
                <div class="bar-row">
                  <div class="bar-meta">
                    <span>{{ m.monthLabel }} ({{ m.count }})</span>
                    <strong>{{ m.totalAmount | currency: s.currency }}</strong>
                  </div>
                  <mat-progress-bar mode="determinate" color="accent" [value]="percent(m.totalAmount, maxMonthlySpend())"></mat-progress-bar>
                </div>
              }
            </div>
          }
        </mat-card>
      </div>
    }

    <h3 class="section-title">Quick Access</h3>
    <div class="cards-grid">
      @for (page of user()?.pages ?? []; track page.code) {
        @if (page.code !== 'DASHBOARD') {
          <mat-card class="nav-card">
            <mat-card-header>
              <mat-icon mat-card-avatar color="primary">{{ page.icon }}</mat-icon>
              <mat-card-title>{{ page.name }}</mat-card-title>
              <mat-card-subtitle>{{ page.controls.join(', ') }}</mat-card-subtitle>
            </mat-card-header>
            <mat-card-actions align="end">
              <a mat-button color="primary" [routerLink]="page.route">Open</a>
            </mat-card-actions>
          </mat-card>
        }
      }
    </div>
  `,
  styles: [`
    .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; gap: 12px; flex-wrap: wrap; }
    h2 { margin: 0 0 4px; font-weight: 600; }
    h3 { margin: 0 0 14px; font-weight: 600; font-size: 16px; }
    .subtitle { margin: 0; color: #64748b; font-size: 14px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 20px; }
    .kpi-card { padding: 16px; }
    .kpi-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; }
    .kpi-value { font-size: 24px; font-weight: 700; margin-top: 6px; color: #0f172a; }
    .kpi-value.green { color: #166534; }
    .kpi-value.amber { color: #b45309; }
    .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    @media (max-width: 768px) { .charts-grid { grid-template-columns: 1fr; } }
    .chart-card { padding: 16px; }
    .bars-list { display: flex; flex-direction: column; gap: 12px; }
    .bar-meta { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
    .empty-note { color: #64748b; font-size: 13px; margin: 0; }
    .section-title { margin-bottom: 12px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 16px; }
    .nav-card:hover { box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); }
  `],
})
export class DashboardComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly snackBar = inject(MatSnackBar);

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

  // Download tenant expense report CSV using authenticated blob request
  downloadCsv(): void {
    this.dashboardService.exportCsv().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `finledger-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.snackBar.open('Failed to export CSV.', 'Close', { duration: 3000 }),
    });
  }
}
