import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  template: `
    <mat-card class="placeholder-card">
      <mat-icon color="primary" class="big-icon">construction</mat-icon>
      <h2>{{ title }}</h2>
      <p>Scheduled for the next implementation phase.</p>
    </mat-card>
  `,
  styles: [`
    .placeholder-card { text-align: center; padding: 48px 16px; }
    .big-icon { font-size: 48px; width: 48px; height: 48px; margin-bottom: 12px; }
  `],
})
export class ComingSoonComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = (this.route.snapshot.data['title'] as string) ?? 'Module';
}
