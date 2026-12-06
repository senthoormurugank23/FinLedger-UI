import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LoadingService } from './core/services/loading.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, MatProgressBarModule],
  template: `
    @if (loading.isLoading()) {
      <mat-progress-bar mode="indeterminate" class="global-api-loader" />
    }
    <router-outlet />
  `,
  styles: [`
    .global-api-loader {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 9999;
      height: 3px;
    }
  `],
})
export class AppComponent {
  readonly loading = inject(LoadingService);
}
