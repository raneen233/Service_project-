import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const NOTIFICATION_TYPES = ['general', 'course', 'quiz', 'assignment', 'payment', 'live', 'progress'];

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, trim: true, maxlength: 150 }) title: string;
  @Prop({ required: true, trim: true, maxlength: 1000 }) message: string;
  @Prop({ enum: NOTIFICATION_TYPES, default: 'general' }) type: string;
  @Prop({ default: false }) read: boolean;
}
export type NotificationDocument = HydratedDocument<Notification>;
export const NotificationSchema = SchemaFactory.createForClass(Notification);
