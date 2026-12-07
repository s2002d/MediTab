import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppNotification, NotificationFeed, PushConfig } from '../models/medremind.models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly swPush = inject(SwPush);

  readonly unreadCount = signal<number>(0);
  readonly items = signal<AppNotification[]>([]);
  readonly pushSupported = this.swPush.isEnabled;

  loadFeed() {
    return this.http.get<NotificationFeed>(`${environment.apiUrl}/notifications`).pipe(
      tap((feed) => {
        this.unreadCount.set(feed.unreadCount);
        this.items.set(feed.items);
      })
    );
  }

  setUnreadCount(count: number): void {
    this.unreadCount.set(count);
  }

  markRead(notificationId: number) {
    return this.http.post<void>(`${environment.apiUrl}/notifications/${notificationId}/read`, {}).pipe(
      tap(() => {
        this.items.update((list) =>
          list.map((item) => (item.id === notificationId ? { ...item, read: true } : item))
        );
        this.unreadCount.set(this.items().filter((i) => !i.read).length);
      })
    );
  }

  markAllRead() {
    return this.http.post<void>(`${environment.apiUrl}/notifications/read-all`, {}).pipe(
      tap(() => {
        this.items.update((list) => list.map((item) => ({ ...item, read: true })));
        this.unreadCount.set(0);
      })
    );
  }

  getPushConfig() {
    return this.http.get<PushConfig>(`${environment.apiUrl}/notifications/push-config`);
  }

  async enableBrowserPush(): Promise<{ subscribed: boolean; message: string }> {
    if (!this.swPush.isEnabled) {
      return {
        subscribed: false,
        message: 'Browser push requires the installed production service worker (PWA).',
      };
    }
    const config = await firstValueFrom(this.getPushConfig());
    if (!config.enabled || !config.publicKey) {
      return {
        subscribed: false,
        message: 'Server Web Push keys are not configured yet.',
      };
    }
    const sub = await this.swPush.requestSubscription({ serverPublicKey: config.publicKey });
    const json = sub.toJSON();
    await firstValueFrom(
      this.http.post(`${environment.apiUrl}/notifications/push-subscriptions`, {
        endpoint: json.endpoint,
        keys: json.keys,
      })
    );
    return { subscribed: true, message: 'Browser push notifications enabled.' };
  }
}
