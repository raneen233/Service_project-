import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import { Observable, concat, defer, from, map, mergeMap } from 'rxjs';
import { NotificationStreamService, SseMessage } from './notification-stream.service';
import { NotificationWatcherService } from './notification-watcher.service';
import { ListNotificationsDto, SendNotificationDto } from './dto/notification.dto';
import { Notification, NotificationDocument } from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name) private model: Model<NotificationDocument>,
    private readonly streams: NotificationStreamService,
    private readonly watcher: NotificationWatcherService,
  ) {}

  async send(dto: SendNotificationDto) {
    const docs = await this.model.insertMany(
      [...new Set(dto.userIds)].map((userId) => ({
        userId, title: dto.title, message: dto.message, type: dto.type,
      })),
    );
    // SSE: push each new notification to the open connections of its user right away
    for (const doc of docs) {
      const unreadCount = await this.unreadCount(doc.userId);
      this.streams.publish({
        userId: doc.userId, type: 'notification', id: String(doc._id),
        data: { notification: doc, unreadCount },
      });
    }
    return { sent: docs.length };
  }

  /**
   * SSE stream of one user: first a `ready` event with the unread count, then (on reconnect)
   * the notifications missed since Last-Event-ID, then live events as they happen.
   */
  stream(userId: string, lastEventId?: string): Observable<SseMessage> {
    this.watcher.start(); // also hear about notifications saved by other copies of this service
    const start = defer(async (): Promise<SseMessage[]> => {
      const out: SseMessage[] = [{ type: 'ready', data: { unreadCount: await this.unreadCount(userId) } }];
      if (lastEventId && isValidObjectId(lastEventId)) {
        const missed = await this.model
          .find({ userId, _id: { $gt: lastEventId } }).sort({ _id: 1 }).limit(50);
        const unreadCount = await this.unreadCount(userId);
        for (const n of missed)
          out.push({ type: 'notification', id: String(n._id), data: { notification: n, unreadCount, replay: true } });
      }
      return out;
    }).pipe(mergeMap((msgs) => from(msgs)));
    // The browser remembers the id of the LAST event and sends it back as Last-Event-ID when it
    // reconnects. Only notification ids are meaningful for replay, so every other event
    // (ready, unread, ping) repeats the id of the last notification seen on this connection.
    let cursor = lastEventId && isValidObjectId(lastEventId)
      ? lastEventId
      : Types.ObjectId.createFromTime(Math.floor(Date.now() / 1000)).toHexString();
    return concat(start, this.streams.stream(userId)).pipe(
      map((m): SseMessage => {
        if (m.type === 'notification' && m.id) { cursor = m.id; return m; }
        return { ...m, id: cursor };
      }),
    );
  }

  private unreadCount(userId: string) {
    return this.model.countDocuments({ userId, read: false });
  }

  private async pushUnread(userId: string) {
    this.streams.publish({ userId, type: 'unread', data: { unreadCount: await this.unreadCount(userId) } });
  }

  async listMine(userId: string, q: ListNotificationsDto) {
    const filter: any = { userId };
    if (q.unread === 'true') filter.read = false;
    const page = q.page ?? 1;
    const items = await this.model
      .find(filter).sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20);
    const unreadCount = await this.model.countDocuments({ userId, read: false });
    return { page, unreadCount, items };
  }

  async readAll(userId: string) {
    const r = await this.model.updateMany({ userId, read: false }, { read: true });
    await this.pushUnread(userId);
    return { updated: r.modifiedCount };
  }

  async markRead(id: string, userId: string) {
    const item = await this.model.findOneAndUpdate({ _id: id, userId }, { read: true }, { new: true });
    if (!item) throw new NotFoundException('Notification not found');
    await this.pushUnread(userId);
    return item;
  }

  async remove(id: string, userId: string) {
    const item = await this.model.findOneAndDelete({ _id: id, userId });
    if (!item) throw new NotFoundException('Notification not found');
    await this.pushUnread(userId);
  }
}
