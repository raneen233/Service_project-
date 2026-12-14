import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// list of lesson ids of each course (set by the instructor or by the Lesson service)
@Schema()
export class CourseLessons {
  @Prop({ required: true, unique: true }) courseId: string;
  @Prop({ type: [String], default: [] }) lessonIds: string[];
}
export type CourseLessonsDocument = HydratedDocument<CourseLessons>;
export const CourseLessonsSchema = SchemaFactory.createForClass(CourseLessons);

@Schema({ timestamps: true })
export class Progress {
  @Prop({ required: true }) studentId: string;
  @Prop({ required: true }) courseId: string;

  @Prop({
    type: [{ _id: false, lessonId: String, completedAt: { type: Date, default: Date.now } }],
    default: [],
  })
  completedLessons: { lessonId: string; completedAt: Date }[];

  @Prop({
    type: [
      {
        _id: false,
        type: { type: String, enum: ['quiz', 'assignment'], required: true },
        refId: { type: String, required: true },
        score: { type: Number, required: true, min: 0 },
        maxScore: { type: Number, required: true, min: 1 },
        date: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  scores: { type: string; refId: string; score: number; maxScore: number; date: Date }[];
}
export type ProgressDocument = HydratedDocument<Progress>;
export const ProgressSchema = SchemaFactory.createForClass(Progress);
// one progress document per student per course
ProgressSchema.index({ studentId: 1, courseId: 1 }, { unique: true });
