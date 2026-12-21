import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AnswerDocument = HydratedDocument<Answer>;

@Schema({ timestamps: true })
export class Answer {
  @Prop({ required: true, index: true }) questionId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true }) text: string;
  createdAt?: Date; // added automatically by timestamps
}

export const AnswerSchema = SchemaFactory.createForClass(Answer);