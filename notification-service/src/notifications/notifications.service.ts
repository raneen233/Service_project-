import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ListNotificationsDto, SendNotificationDto } from './dto/notification.dto';
import { Notification, NotificationDocument } from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(@InjectModel(Notification.name) private model: Model<NotificationDocument>) {}

  async send(dto: SendNotificationDto) {
    const docs = await this.model.insertMany(
      [...new Set(dto.userIds)].map((userId) => ({
        userId, title: dto.title, message: dto.message, type: dto.type,
      })),
    );
    return { sent: docs.length };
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
    return { updated: r.modifiedCount };
  }

  async markRead(id: string, userId: string) {
    const item = await this.model.findOneAndUpdate({ _id: id, userId }, { read: true }, { new: true });
    if (!item) throw new NotFoundException('Notification not found');
    return item;
  }

  async remove(id: string, userId: string) {
    const item = await this.model.findOneAndDelete({ _id: id, userId });
    if (!item) throw new NotFoundException('Notification not found');
  }
}
