import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type QuestionDocument = HydratedDocument<Question>;

@Schema({ timestamps: true })
export class Question {
  @Prop({ required: true, index: true }) lessonId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true }) text: string;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);