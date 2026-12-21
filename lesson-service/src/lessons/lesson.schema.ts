import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LessonDocument = HydratedDocument<Lesson>;

@Schema({ timestamps: true })
export class Lesson {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) content: string;
  @Prop() videoUrl?: string;
  @Prop({ required: true }) order: number;
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);