import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type EnrollmentDocument = HydratedDocument<Enrollment>;

@Schema({ timestamps: true })
export class Enrollment {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true, enum: ['active', 'cancelled'], default: 'active' }) status: string;
  @Prop({ required: true, enum: ['free', 'paid'] }) source: string;
  @Prop() paymentId?: string;
}

export const EnrollmentSchema = SchemaFactory.createForClass(Enrollment);
// A student can be enrolled in a course only once
EnrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });
