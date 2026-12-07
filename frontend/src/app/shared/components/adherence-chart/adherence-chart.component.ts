import { Component, input } from '@angular/core';
import { AdherenceDay } from '../../../core/models/medremind.models';

@Component({
  selector: 'app-adherence-chart',
  standalone: true,
  template: `
    <div class="chart-wrap" role="region" aria-label="7-day medicine adherence">
      @for (day of days(); track day.date) {
        <div class="day-col">
          <div class="pct-label">
            {{ day.adherencePercent !== null ? day.adherencePercent + '%' : '—' }}
          </div>
          <div class="bar-track" [attr.title]="tooltip(day)">
            @if (day.adherencePercent !== null) {
              <div
                class="bar-fill"
                [class.bar-good]="day.adherencePercent >= 80"
                [class.bar-warn]="day.adherencePercent >= 50 && day.adherencePercent < 80"
                [class.bar-low]="day.adherencePercent < 50"
                [style.height.%]="Math.max(8, day.adherencePercent)"
              ></div>
            } @else {
              <div class="bar-empty"></div>
            }
          </div>
          <div class="date-label">{{ shortDay(day.date) }}</div>
        </div>
      }
    </div>
    <p class="legend mr-muted">
      Pending doses are not counted against adherence.
    </p>
  `,
  styles: `
    .chart-wrap {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 0.5rem;
      align-items: end;
      padding-top: 0.5rem;
    }
    .day-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
    }
    .pct-label {
      font-size: 0.85rem;
      font-weight: 600;
    }
    .bar-track {
      width: 100%;
      max-width: 42px;
      height: 110px;
      background: var(--mr-surface-alt);
      border: 1px solid var(--mr-border);
      border-radius: 10px;
      display: flex;
      align-items: flex-end;
      overflow: hidden;
    }
    .bar-fill {
      width: 100%;
      transition: height 200ms ease;
    }
    .bar-good {
      background: #15803d;
    }
    .bar-warn {
      background: #b45309;
    }
    .bar-low {
      background: #b91c1c;
    }
    .bar-empty {
      width: 100%;
      height: 4px;
      background: var(--mr-border);
    }
    .date-label {
      font-size: 0.8rem;
      color: var(--mr-text-muted);
    }
    .legend {
      margin: 0.75rem 0 0;
      font-size: 0.875rem;
    }
  `,
})
export class AdherenceChartComponent {
  protected readonly Math = Math;
  readonly days = input.required<AdherenceDay[]>();

  shortDay(isoDate: string): string {
    const [, month, day] = isoDate.split('-');
    return `${day}/${month}`;
  }

  tooltip(day: AdherenceDay): string {
    if (day.adherencePercent === null) {
      return `${day.date}: No completed or missed doses`;
    }
    return `${day.date}: ${day.takenCount} taken, ${day.skippedCount} skipped, ${day.missedCount} missed`;
  }
}
