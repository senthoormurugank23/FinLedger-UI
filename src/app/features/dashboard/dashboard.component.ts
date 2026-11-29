import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatIconModule, MatButtonModule],
  template: `
    <div class="header-row">
      <div>
        <h2>Welcome, {{ user()?.fullName }}</h2>
        <p class="subtitle">Organization: <strong>{{ user()?.tenantName }}</strong> · Role: <strong>{{ user()?.role }}</strong> · Currency: <strong>{{ user()?.currency }}</strong></p>
      </div>
    </div>

    <div class="cards-grid">
      @for (page of user()?.pages ?? []; track page.code) {
        @if (page.code !== 'DASHBOARD') {
          <mat-card class="nav-card">
            <mat-card-header>
              <mat-icon mat-card-avatar color="primary">{{ page.icon }}</mat-icon>
              <mat-card-title>{{ page.name }}</mat-card-title>
              <mat-card-subtitle>Permissions: {{ page.controls.join(', ') }}</mat-card-subtitle>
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
    .header-row { margin-bottom: 20px; }
    h2 { margin: 0 0 4px; font-weight: 600; }
    .subtitle { margin: 0; color: #64748b; font-size: 14px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
    .nav-card { transition: box-shadow 0.2s; }
    .nav-card:hover { box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); }
  `],
})
export class DashboardComponent {
  private readonly auth = inject(AuthService);
  readonly user = this.auth.currentUser;
}
