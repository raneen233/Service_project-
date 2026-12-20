import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class Question {
  @Prop({ required: true }) text: string;
  @Prop({ type: [String], required: true }) options: string[];
  @Prop({ required: true }) correctIndex: number;
}
export const QuestionSchema = SchemaFactory.createForClass(Question);

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ default: 0 }) durationMinutes: number; // 0 = no time limit
  @Prop({ type: [QuestionSchema], default: [] }) questions: Question[];
  @Prop({ required: true }) createdBy: string;
}
export type QuizDocument = HydratedDocument<Quiz>;
export const QuizSchema = SchemaFactory.createForClass(Quiz);
