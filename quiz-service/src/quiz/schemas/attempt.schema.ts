import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Attempt {
  @Prop({ required: true }) quizId: string;
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true, index: true }) studentId: string;
  @Prop({ type: [Number], required: true }) answers: number[];
  @Prop({ required: true }) score: number;
  @Prop({ required: true }) total: number;
}
export type AttemptDocument = HydratedDocument<Attempt>;
export const AttemptSchema = SchemaFactory.createForClass(Attempt);
// one attempt per student per quiz
AttemptSchema.index({ quizId: 1, studentId: 1 }, { unique: true });
