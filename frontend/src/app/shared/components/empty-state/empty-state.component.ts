import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="empty-box mr-card">
      <mat-icon class="empty-icon" aria-hidden="true">{{ icon() }}</mat-icon>
      <h3>{{ title() }}</h3>
      @if (subtitle()) {
        <p class="mr-muted">{{ subtitle() }}</p>
      }
      @if (actionLabel()) {
        <button mat-flat-button color="primary" class="mr-touch-btn" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: `
    .empty-box {
      text-align: center;
      padding: 2rem 1.25rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
    }
    .empty-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: var(--mr-primary);
    }
    h3 {
      margin: 0;
      font-size: 1.25rem;
    }
    p {
      margin: 0;
      max-width: 420px;
    }
  `,
})
export class EmptyStateComponent {
  readonly icon = input('info');
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}
