import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SessionDocument = HydratedDocument<Session>;

@Schema({ timestamps: true })
export class Session {
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) startsAt: Date;
  @Prop({ required: true }) meetingUrl: string;
  @Prop({ required: true }) instructorId: string;
}

export const SessionSchema = SchemaFactory.createForClass(Session);