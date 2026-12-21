import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, mongo } from 'mongoose';
import { NotificationStreamService } from './notification-stream.service';
import { Notification, NotificationDocument } from './schemas/notification.schema';

/**
 * Lets several copies of this service run at once (as on Vercel).
 * The SSE event bus lives in the memory of one copy, so a notification saved by copy B never
 * reached a browser connected to copy A. Every copy therefore watches this service's own
 * collection (a MongoDB change stream) and puts each new notification on its own bus.
 */
@Injectable()
export class NotificationWatcherService implements OnModuleDestroy {
  private static readonly RETRY_MS = 5_000;
  private static readonly NOT_SUPPORTED = 40573; // a MongoDB without replica set has no change streams

  private readonly logger = new Logger(NotificationWatcherService.name);
  private changes?: mongo.ChangeStream;
  private started = false;
  private closing = false;

  constructor(
    @InjectModel(Notification.name) private readonly model: Model<NotificationDocument>,
    private readonly streams: NotificationStreamService,
  ) {}

  /** Called when a browser connects: a copy without open connections has nobody to tell. */
  start() {
    if (this.started) return;
    this.started = true;
    void this.run();
  }

  async onModuleDestroy() {
    this.closing = true;
    await this.changes?.close().catch(() => undefined);
  }

  private async run() {
    while (!this.closing) {
      // Start slightly in the past, so nothing is missed while the change stream opens.
      // A notification that was already pushed is ignored by the bus.
      const since = new mongo.Timestamp({ t: Math.floor(Date.now() / 1000) - 2, i: 1 });
      try {
        this.changes = this.model.collection.watch([{ $match: { operationType: 'insert' } }], {
          startAtOperationTime: since,
        });
        for await (const change of this.changes) {
          if (change.operationType === 'insert') await this.push(change.fullDocument);
        }
      } catch (err: any) {
        if (this.closing) return;
        if (err?.code === NotificationWatcherService.NOT_SUPPORTED) {
          this.logger.warn('No change streams on this MongoDB: live updates only reach this copy of the service');
          return;
        }
        this.logger.warn(`Watching notifications stopped (${err?.message}), trying again`);
      }
      await this.changes?.close().catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, NotificationWatcherService.RETRY_MS));
    }
  }

  private async push(notification: mongo.BSON.Document) {
    const { userId } = notification;
    const unreadCount = await this.model.countDocuments({ userId, read: false });
    this.streams.publish({
      userId, type: 'notification', id: String(notification._id), data: { notification, unreadCount },
    });
  }
}
