import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message, MessageDocument } from './message.schema.js';

@Injectable()
export class MessagesService {
  constructor(@InjectModel(Message.name) private model: Model<MessageDocument>) {}

  create(data: { courseId: string; userId: string; text: string }) {
    return this.model.create(data);
  }

  async findByCourse(courseId: string, limit = 50) {
    const messages = await this.model.find({ courseId }).sort({ createdAt: -1 }).limit(limit).exec();
    return messages.reverse();
  }
}