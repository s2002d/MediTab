import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DoseStatus, DoseTimeliness } from '../../../core/models/medremind.models';

@Component({
  selector: 'app-dose-status-badge',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <span class="badge" [class]="'badge-' + status().toLowerCase()" [attr.aria-label]="'Status: ' + label()">
      <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
      <span>{{ label() }}</span>
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.95rem;
      line-height: 1.2;
    }
    mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }
    .badge-taken {
      background: var(--mr-taken-bg);
      color: var(--mr-taken-fg);
    }
    .badge-due {
      background: var(--mr-due-bg);
      color: var(--mr-due-fg);
    }
    .badge-missed {
      background: var(--mr-missed-bg);
      color: var(--mr-missed-fg);
    }
    .badge-skipped {
      background: var(--mr-skipped-bg);
      color: var(--mr-skipped-fg);
    }
    .badge-pending {
      background: var(--mr-pending-bg);
      color: var(--mr-pending-fg);
    }
  `,
})
export class DoseStatusBadgeComponent {
  readonly status = input.required<DoseStatus>();
  readonly timeliness = input<DoseTimeliness | null>(null);

  readonly label = computed(() => {
    switch (this.status()) {
      case 'TAKEN':
        return this.timeliness() === 'LATE' ? 'Taken (Late)' : 'Taken';
      case 'DUE':
        return 'Due';
      case 'MISSED':
        return 'Missed';
      case 'SKIPPED':
        return 'Skipped';
      case 'PENDING':
        return 'Upcoming';
    }
  });

  readonly icon = computed(() => {
    switch (this.status()) {
      case 'TAKEN':
        return 'check_circle';
      case 'DUE':
        return 'notifications_active';
      case 'MISSED':
        return 'error';
      case 'SKIPPED':
        return 'do_not_disturb_on';
      case 'PENDING':
        return 'schedule';
    }
  });
}
