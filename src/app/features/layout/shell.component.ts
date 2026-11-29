import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../core/services/auth.service';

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
  ],
  template: `
    <mat-sidenav-container class="shell-container">
      <mat-sidenav
        #drawer
        [mode]="isHandset() ? 'over' : 'side'"
        [opened]="!isHandset()"
        class="sidenav"
      >
        <div class="brand">
          <mat-icon color="primary">account_balance_wallet</mat-icon>
          <div>
            <div class="brand-title">FinLedger</div>
            <div class="brand-sub">{{ user()?.tenantName }}</div>
          </div>
        </div>

        <mat-nav-list>
          @for (page of pages(); track page.code) {
            <a
              mat-list-item
              [routerLink]="page.route"
              routerLinkActive="active-link"
              (click)="isHandset() && drawer.close()"
            >
              <mat-icon matListItemIcon>{{ page.icon }}</mat-icon>
              <span matListItemTitle>{{ page.name }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar color="primary" class="topbar">
          @if (isHandset()) {
            <button
              mat-icon-button
              (click)="drawer.toggle()"
              aria-label="Toggle navigation"
            >
              <mat-icon>menu</mat-icon>
            </button>
          }
          <span class="toolbar-title">{{ user()?.tenantName }}</span>
          <span class="spacer"></span>
          <span class="currency-pill">{{ user()?.currency }}</span>
          <span class="user-role hide-mobile"
            >{{ user()?.fullName }} ({{ user()?.role }})</span
          >
          <button
            mat-icon-button
            (click)="auth.logout()"
            aria-label="Sign out"
            title="Sign out"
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
      .sidenav {
        width: 240px;
        background: #ffffff;
        border-right: 1px solid #e2e8f0;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 18px 16px;
        border-bottom: 1px solid #e2e8f0;
      }
      .brand-title {
        font-weight: 700;
        font-size: 17px;
        color: #0f172a;
      }
      .brand-sub {
        font-size: 12px;
        color: #64748b;
      }
      .active-link {
        background: #e0f2fe !important;
        color: #0369a1 !important;
        font-weight: 500;
      }
      .topbar {
        position: sticky;
        top: 0;
        z-index: 10;
        background: #1d4ed8;
        color: #ffffff;
      }
      .topbar button {
        color: #ffffff;
      }
      .toolbar-title {
        font-size: 16px;
        font-weight: 500;
      }
      .spacer {
        flex: 1 1 auto;
      }
      .currency-pill {
        background: rgba(255, 255, 255, 0.2);
        padding: 4px 10px;
        border-radius: 12px;
        font-size: 12px;
        margin-right: 10px;
      }
      .user-role {
        font-size: 13px;
        margin-right: 8px;
      }
      @media (max-width: 600px) {
        .hide-mobile {
          display: none;
        }
      }
    `,
  ],
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly breakpointObserver = inject(BreakpointObserver);

  readonly user = this.auth.currentUser;
  readonly pages = computed(() => this.user()?.pages ?? []);
  readonly isHandset = toSignal(
    this.breakpointObserver
      .observe(Breakpoints.Handset)
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );
}
