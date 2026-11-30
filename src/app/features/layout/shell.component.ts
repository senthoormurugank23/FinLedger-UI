import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { AccountDetailsDialogComponent } from './account-details-dialog.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  template: `
    <mat-sidenav-container class="shell-container">
      <mat-sidenav
        #drawer
        [mode]="isHandset() ? 'over' : 'side'"
        [opened]="!isHandset()"
        class="sidenav"
      >
        <!-- Sidebar Brand -->
        <div class="brand">
          <div class="brand-icon-box">
            <mat-icon class="brand-icon">account_balance_wallet</mat-icon>
          </div>
          <div class="brand-info">
            <div class="brand-title">FinLedger</div>
            <div class="brand-sub" [title]="user()?.tenantName">
              {{ user()?.tenantName }}
            </div>
          </div>
        </div>

        <!-- Navigation Links -->
        <mat-nav-list class="nav-list">
          @for (page of pages(); track page.code) {
            <a
              mat-list-item
              [routerLink]="page.route"
              routerLinkActive="active-link"
              (click)="isHandset() && drawer.close()"
              [matTooltip]="'Open ' + page.name"
              matTooltipPosition="right"
              class="nav-item"
            >
              <mat-icon matListItemIcon class="nav-icon">{{
                page.icon
              }}</mat-icon>
              <span matListItemTitle class="nav-text">{{ page.name }}</span>
            </a>
          }
        </mat-nav-list>

        <!-- Sidebar Footer -->
        <div class="sidenav-footer">
          <div class="user-chip">
            <div class="user-avatar">{{ userInitials() }}</div>
            <div class="user-details">
              <span class="user-name">{{ user()?.fullName }}</span>
              <span class="user-role-badge">{{ user()?.role }}</span>
            </div>
          </div>
        </div>
      </mat-sidenav>

      <mat-sidenav-content class="content-wrapper">
        <!-- Vibrant Violet Topbar -->
        <mat-toolbar class="topbar">
          @if (isHandset()) {
            <button
              mat-icon-button
              (click)="drawer.toggle()"
              aria-label="Toggle navigation"
              matTooltip="Toggle navigation menu"
              class="header-action-btn"
            >
              <mat-icon>menu</mat-icon>
            </button>
          }

          <div class="workspace-brand">
            <mat-icon class="workspace-icon">business</mat-icon>
            <span class="toolbar-title">{{ user()?.tenantName }}</span>
          </div>

          <span class="spacer"></span>

          <!-- Operating Currency Tag -->
          <div
            class="currency-pill"
            matTooltip="Tenant default operating currency"
          >
            <mat-icon class="pill-icon">payments</mat-icon>
            <span>{{ user()?.currency }}</span>
          </div>

          <!-- Account & Company Details Button -->
          <button
            mat-stroked-button
            (click)="openAccountDetails()"
            class="account-details-btn"
            matTooltip="View user profile and company workspace details"
            matTooltipPosition="below"
          >
            <mat-icon class="pill-icon">account_circle</mat-icon>
            <span class="btn-text hide-mobile">{{ user()?.fullName }}</span>
            <span class="role-tag hide-mobile">{{ user()?.role }}</span>
          </button>

          <!-- Logout Button with SweetAlert confirmation -->
          <button
            mat-icon-button
            (click)="confirmLogout()"
            aria-label="Sign out"
            matTooltip="Sign out of FinLedger"
            matTooltipPosition="below"
            class="header-action-btn"
          >
            <mat-icon>logout</mat-icon>
          </button>
        </mat-toolbar>

        <main class="page-container">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [
    `
      .shell-container {
        height: 100vh;
      }
      .content-wrapper {
        background-color: #f8fafc;
      }
      .sidenav {
        width: 256px;
        background: #ffffff;
        border-right: 1px solid #e2e8f0;
        display: flex;
        flex-direction: column;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 18px;
        border-bottom: 1px solid #f1f5f9;
        background: linear-gradient(180deg, #fbfaff 0%, #ffffff 100%);
      }
      .brand-icon-box {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: #ede9fe;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .brand-icon {
        color: #7c3aed;
        font-size: 24px;
        width: 24px;
        height: 24px;
      }
      .brand-info {
        overflow: hidden;
      }
      .brand-title {
        font-weight: 800;
        font-size: 18px;
        letter-spacing: -0.5px;
        background: linear-gradient(135deg, #6d28d9, #8b5cf6);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .brand-sub {
        font-size: 12px;
        color: #64748b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-weight: 500;
      }
      .nav-list {
        padding: 12px 10px;
        flex: 1;
      }
      .nav-item {
        border-radius: 10px !important;
        margin-bottom: 4px;
        color: #334155;
        transition: all 0.15s ease-in-out;
      }
      .nav-item:hover {
        background: #f5f3ff !important;
        color: #6d28d9 !important;
      }
      .nav-item:hover .nav-icon {
        color: #6d28d9 !important;
      }
      .nav-icon {
        color: #64748b;
        transition: color 0.15s ease;
      }
      .nav-text {
        font-weight: 500;
        font-size: 14px;
      }
      .active-link {
        background: #ede9fe !important;
        color: #6d28d9 !important;
        font-weight: 600;
        border-left: 4px solid #7c3aed;
      }
      .active-link .nav-icon {
        color: #7c3aed !important;
      }
      .sidenav-footer {
        padding: 16px;
        border-top: 1px solid #f1f5f9;
        background: #faf5ff;
        margin-top: auto;
      }
      .user-chip {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .user-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: #7c3aed;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 13px;
        box-shadow: 0 2px 4px rgba(124, 58, 237, 0.3);
      }
      .user-details {
        overflow: hidden;
      }
      .user-name {
        display: block;
        font-size: 13px;
        font-weight: 600;
        color: #1e293b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .user-role-badge {
        display: inline-block;
        font-size: 11px;
        color: #6d28d9;
        font-weight: 600;
      }
      .topbar {
        position: sticky;
        top: 0;
        z-index: 10;
        background: linear-gradient(
          90deg,
          #5b21b6 0%,
          #6d28d9 50%,
          #7c3aed 100%
        );
        color: #ffffff;
        box-shadow: 0 2px 10px rgba(91, 33, 182, 0.25);
        height: 64px;
      }
      .header-action-btn {
        color: #ffffff !important;
      }
      .workspace-brand {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-left: 8px;
      }
      .workspace-icon {
        color: #ddd6fe;
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .toolbar-title {
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.2px;
      }
      .spacer {
        flex: 1 1 auto;
      }
      .currency-pill {
        background: rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(8px);
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 700;
        margin-right: 12px;
        display: flex;
        align-items: center;
        gap: 5px;
        border: 1px solid rgba(255, 255, 255, 0.25);
      }
      .pill-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }
      .user-pill {
        background: rgba(255, 255, 255, 0.15);
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 13px;
        margin-right: 8px;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .role-tag {
        background: #ffffff;
        color: #5b21b6;
        font-size: 11px;
        font-weight: 700;
        padding: 1px 7px;
        border-radius: 6px;
      }
      .account-details-btn {
        background: rgba(255, 255, 255, 0.18) !important;
        color: #ffffff !important;
        border: 1px solid rgba(255, 255, 255, 0.3) !important;
        border-radius: 999px !important;
        height: 36px !important;
        padding: 0 14px !important;
        margin-right: 8px;
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        transition: all 0.2s;

        &:hover {
          background: rgba(255, 255, 255, 0.28) !important;
          border-color: rgba(255, 255, 255, 0.5) !important;
        }
      }
      @media (max-width: 680px) {
        .hide-mobile {
          display: none !important;
        }
      }
    `,
  ],
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly dialog = inject(MatDialog);

  readonly user = this.auth.currentUser;
  readonly pages = computed(() => this.user()?.pages ?? []);
  readonly isHandset = toSignal(
    this.breakpointObserver
      .observe(Breakpoints.Handset)
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  // Derive user initials for the avatar circle
  readonly userInitials = computed(() => {
    const name = this.user()?.fullName?.trim() ?? '';
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  });

  // Open modal displaying user and company workspace details
  openAccountDetails(): void {
    const currentUser = this.user();
    if (!currentUser) return;
    this.dialog.open(AccountDetailsDialogComponent, {
      data: currentUser,
      width: '560px',
      maxWidth: '95vw',
    });
  }

  // Prompt user confirmation before terminating session
  confirmLogout(): void {
    AlertService.confirm(
      'Sign Out',
      'Are you sure you want to log out of your workspace?',
      'Yes, Sign Out',
      'Cancel',
    ).then((ok) => {
      if (ok) {
        AlertService.toast('Signed out successfully.');
        this.auth.logout();
      }
    });
  }
}
