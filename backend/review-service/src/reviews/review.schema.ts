import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: true })
export class Review {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop() comment?: string;
  @Prop({ default: 'Student' }) authorName: string;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
// one review per student per course
ReviewSchema.index({ courseId: 1, userId: 1 }, { unique: true });
