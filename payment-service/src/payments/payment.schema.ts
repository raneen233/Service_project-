import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentDocument = HydratedDocument<Payment>;

@Schema({ timestamps: true })
export class Payment {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true, min: 0 }) amount: number;
  @Prop({ required: true }) currency: string;
  @Prop({ required: true, enum: ['pending', 'succeeded', 'failed'], default: 'pending' }) status: string;
  @Prop() completedAt?: Date;

  // Webhook delivery record: evidence that the event was pushed to the Enrollment service
  @Prop() webhookEventId?: string;
  @Prop({ default: false }) webhookDelivered: boolean;
  @Prop({ default: 0 }) webhookAttempts: number;
  @Prop() webhookDeliveredAt?: Date;
  @Prop() webhookLastError?: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
