import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { AppNotification } from '../../core/models/medremind.models';
import { NotificationService } from '../../core/services/notification.service';
import { extractFriendlyError } from '../../core/utils/error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [MatButtonModule, MatButtonToggleModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="mr-page">
      <div class="header-row">
        <div>
          <h1>Notifications</h1>
          <p class="mr-muted">
            Web alerts and reminders for due, taken, missed, low-stock, and channelling events.
          </p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button class="mr-touch-btn" (click)="enablePush()">
            <mat-icon>notifications_active</mat-icon>
            Enable browser push
          </button>
          @if (unreadCount() > 0) {
            <button mat-flat-button color="primary" class="mr-touch-btn" (click)="markAllRead()">
              Mark all read
            </button>
          }
        </div>
      </div>

      @if (statusMessage()) {
        <div class="mr-success-banner" role="status">{{ statusMessage() }}</div>
      }
      @if (errorMessage()) {
        <div class="mr-error-banner" role="alert">{{ errorMessage() }}</div>
      }

      <div class="filter-row">
        <mat-button-toggle-group
          [value]="filter()"
          (change)="filter.set($event.value)"
          aria-label="Filter notifications"
        >
          <mat-button-toggle value="all">All ({{ items().length }})</mat-button-toggle>
          <mat-button-toggle value="unread">Unread ({{ unreadCount() }})</mat-button-toggle>
        </mat-button-toggle-group>
      </div>

      @if (visibleItems().length === 0) {
        <app-empty-state
          icon="notifications_none"
          title="No notifications to show"
          subtitle="Reminders for due or missed doses, low stock, and upcoming channelling visits appear here."
        />
      } @else {
        <div class="notif-list">
          @for (item of visibleItems(); track item.id) {
            <article class="mr-card notif-card" [class.unread]="!item.read">
              <div class="notif-head">
                <div class="title-row">
                  <mat-icon aria-hidden="true">{{ iconFor(item.type) }}</mat-icon>
                  <h2>{{ item.title }}</h2>
                </div>
                <span class="mr-muted">{{ formatDateTime(item.createdAt) }}</span>
              </div>
              <p>{{ item.message }}</p>
              @if (!item.read) {
                <button mat-stroked-button class="mr-touch-btn" (click)="markRead(item)">
                  Mark read
                </button>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .header-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    h1 {
      margin: 0;
    }
    .header-row p {
      margin: 0.25rem 0 0;
    }
    .header-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
    }
    .filter-row {
      margin-bottom: 1rem;
    }
    .notif-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .notif-card.unread {
      border-color: var(--mr-primary);
      border-width: 2px;
    }
    .notif-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .title-row h2 {
      margin: 0;
      font-size: 1.1rem;
    }
  `,
})
export class NotificationListComponent implements OnInit {
  private readonly notificationService = inject(NotificationService);

  readonly items = this.notificationService.items;
  readonly unreadCount = this.notificationService.unreadCount;
  readonly filter = signal<'all' | 'unread'>('all');
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');

  readonly visibleItems = computed(() =>
    this.filter() === 'unread' ? this.items().filter((i) => !i.read) : this.items()
  );

  ngOnInit(): void {
    this.notificationService.loadFeed().subscribe({
      error: (err) => this.errorMessage.set(extractFriendlyError(err)),
    });
  }

  markRead(item: AppNotification): void {
    this.notificationService.markRead(item.id).subscribe({
      error: (err) => this.errorMessage.set(extractFriendlyError(err)),
    });
  }

  markAllRead(): void {
    this.notificationService.markAllRead().subscribe({
      error: (err) => this.errorMessage.set(extractFriendlyError(err)),
    });
  }

  async enablePush(): Promise<void> {
    this.errorMessage.set('');
    this.statusMessage.set('');
    try {
      const result = await this.notificationService.enableBrowserPush();
      this.statusMessage.set(result.message);
    } catch (err) {
      this.errorMessage.set(extractFriendlyError(err, 'Could not enable browser push.'));
    }
  }

  iconFor(type: AppNotification['type']): string {
    switch (type) {
      case 'DOSE_DUE':
        return 'notifications_active';
      case 'DOSE_TAKEN_ON_TIME':
        return 'check_circle';
      case 'DOSE_TAKEN_LATE':
        return 'schedule';
      case 'DOSE_MISSED':
        return 'error';
      case 'LOW_STOCK':
        return 'inventory_2';
      case 'CHANNELLING_TOMORROW':
        return 'event';
    }
  }

  formatDateTime(iso: string): string {
    return iso.replace('T', ' ').slice(0, 16);
  }
}
