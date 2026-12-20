import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * One attempt = one student taking one quiz.
 * It is created when the student starts the quiz and finished when they submit
 * (or when the time is over), so the leaderboard can follow it live.
 */
@Schema({ timestamps: true })
export class Attempt {
  @Prop({ required: true }) quizId: string;
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true, index: true }) studentId: string;
  @Prop({ type: [Number], default: [] }) answers: number[]; // -1 = not answered yet
  @Prop({ default: 0 }) score: number;                      // number of correct answers
  @Prop({ required: true }) total: number;
  @Prop({ enum: ['in_progress', 'submitted'], default: 'in_progress' }) status: string;
  @Prop({ default: () => new Date() }) startedAt: Date;
  @Prop({ type: Date, default: null }) deadlineAt: Date | null; // null = no time limit
  @Prop({ type: Date, default: null }) submittedAt: Date | null;
}
export type AttemptDocument = HydratedDocument<Attempt>;
export const AttemptSchema = SchemaFactory.createForClass(Attempt);
// one attempt per student per quiz (the database itself refuses a second one)
AttemptSchema.index({ quizId: 1, studentId: 1 }, { unique: true });
