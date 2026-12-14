import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProcessedEventDocument = HydratedDocument<ProcessedEvent>;

/** Every webhook event already handled. Used to ignore duplicates (idempotency). */
@Schema({ timestamps: true })
export class ProcessedEvent {
  @Prop({ required: true, unique: true }) eventId: string;
  @Prop({ required: true }) type: string;
  @Prop({ required: true }) paymentId: string;
}

export const ProcessedEventSchema = SchemaFactory.createForClass(ProcessedEvent);
