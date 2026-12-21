import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Submission {
  @Prop({ required: true }) assignmentId: string;
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true, index: true }) studentId: string;
  @Prop({ required: true }) content: string;
  @Prop() fileUrl?: string;
  @Prop({ default: () => new Date() }) submittedAt: Date;
  @Prop({ enum: ['submitted', 'graded'], default: 'submitted' }) status: string;
  @Prop() score?: number;
  @Prop() feedback?: string;
  @Prop() gradedBy?: string;
}
export type SubmissionDocument = HydratedDocument<Submission>;
export const SubmissionSchema = SchemaFactory.createForClass(Submission);
// one submission per student per assignment
SubmissionSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });
