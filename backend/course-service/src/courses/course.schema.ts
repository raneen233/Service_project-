import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CourseDocument = HydratedDocument<Course>;

@Schema({ timestamps: true })
export class Course {
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) description: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, index: true }) instructorId: string;
  @Prop({ required: true, enum: ['Programming', 'Data', 'Security', 'Design'], index: true })
category: string;
@Prop({ required: true, min: 0, default: 0 }) lessons: number;
@Prop({ default: 'teal' }) color: string; // picks the card artwork colour: teal | amber | violet | coral
}

export const CourseSchema = SchemaFactory.createForClass(Course);
