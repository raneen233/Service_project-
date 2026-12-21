import { Injectable } from '@nestjs/common';
import { Observable, Subject, filter, interval, map, merge } from 'rxjs';

export type StreamEvent = { userId: string; type: 'notification' | 'unread'; id?: string; data: unknown };
export type SseMessage = { type: string; id?: string; data: unknown };

/**
 * In-memory event bus for the SSE feature. NotificationsService publishes an event
 * whenever a notification is created / read / deleted; every open browser connection
 * of that user is subscribed through stream(userId) and receives it immediately.
 */
@Injectable()
export class NotificationStreamService {
  private readonly bus = new Subject<StreamEvent>();

  publish(event: StreamEvent) {
    this.bus.next(event);
  }

  /** Events of one user + a heartbeat comment-like event so proxies keep the connection open. */
  stream(userId: string): Observable<SseMessage> {
    const mine = this.bus.pipe(
      filter((e) => e.userId === userId),
      map(({ type, id, data }): SseMessage => ({ type, id, data })),
    );
    const heartbeat = interval(25_000).pipe(map((): SseMessage => ({ type: 'ping', data: { t: Date.now() } })));
    return merge(mine, heartbeat);
  }
}
