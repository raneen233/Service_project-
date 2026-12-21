import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RecordScoreDto } from './dto/progress.dto';
import { NotificationClient } from './notification.client';
import {
  CourseLessons, CourseLessonsDocument, Progress, ProgressDocument,
} from './schemas/progress.schema';

@Injectable()
export class ProgressService {
  constructor(
    @InjectModel(CourseLessons.name) private courses: Model<CourseLessonsDocument>,
    @InjectModel(Progress.name) private progress: Model<ProgressDocument>,
    private notifier: NotificationClient,
  ) {}

  private summary(p: ProgressDocument, course: CourseLessonsDocument | null) {
    const lessonIds = course?.lessonIds ?? [];
    const completedCount = p.completedLessons.filter((l) => lessonIds.includes(l.lessonId)).length;
    const total = p.scores.reduce((s, x) => s + x.score, 0);
    const max = p.scores.reduce((s, x) => s + x.maxScore, 0);
    return {
      studentId: p.studentId,
      courseId: p.courseId,
      completedLessons: p.completedLessons,
      completedCount,
      totalLessons: lessonIds.length,
      percentage: lessonIds.length ? Math.round((completedCount / lessonIds.length) * 100) : 0,
      scores: p.scores,
      averageScore: max ? Math.round((total / max) * 100) : null,
    };
  }

  private findOrCreate(studentId: string, courseId: string) {
    return this.progress.findOneAndUpdate(
      { studentId, courseId },
      { $setOnInsert: { studentId, courseId } },
      { upsert: true, returnDocument: 'after' },
    );
  }

  async setLessons(courseId: string, lessonIds: string[]) {
    const c = await this.courses.findOneAndUpdate(
      { courseId },
      { lessonIds: [...new Set(lessonIds)] },
      { upsert: true, returnDocument: 'after' },
    );
    return { courseId: c.courseId, lessonIds: c.lessonIds };
  }

  async completeLesson(studentId: string, courseId: string, lessonId: string) {
    const course = await this.courses.findOne({ courseId });
    if (!course || !course.lessonIds.includes(lessonId))
      throw new NotFoundException('Lesson not found in this course');

    await this.findOrCreate(studentId, courseId);
    const result = await this.progress.updateOne(
      { studentId, courseId, 'completedLessons.lessonId': { $ne: lessonId } },
      { $push: { completedLessons: { lessonId } } },
    );
    const data = this.summary((await this.progress.findOne({ studentId, courseId }))!, course);
    if (result.modifiedCount && data.percentage === 100) {
      await this.notifier.notify(studentId, 'Course completed', `You completed all lessons of course ${courseId}`);
    }
    return data;
  }

  async uncompleteLesson(studentId: string, courseId: string, lessonId: string) {
    const p = await this.progress.findOneAndUpdate(
      { studentId, courseId },
      { $pull: { completedLessons: { lessonId } } },
      { returnDocument: 'after' },
    );
    if (!p) throw new NotFoundException('No progress found');
    return this.summary(p, await this.courses.findOne({ courseId }));
  }

  async recordScore(dto: RecordScoreDto) {
    if (dto.score > dto.maxScore) throw new BadRequestException('score cannot exceed maxScore');
    const { studentId, courseId, type, refId, score, maxScore } = dto;
    await this.findOrCreate(studentId, courseId);
    const entry = { type, refId, score, maxScore, date: new Date() };
    // the same quiz/assignment is updated instead of duplicated
    const updated = await this.progress.updateOne(
      { studentId, courseId, scores: { $elemMatch: { type, refId } } },
      { $set: { 'scores.$': entry } },
    );
    if (!updated.matchedCount) {
      await this.progress.updateOne({ studentId, courseId }, { $push: { scores: entry } });
    }
    return this.summary(
      (await this.progress.findOne({ studentId, courseId }))!,
      await this.courses.findOne({ courseId }),
    );
  }

  async mine(studentId: string) {
    const list = await this.progress.find({ studentId });
    const courses = await this.courses.find({ courseId: { $in: list.map((p) => p.courseId) } });
    return list.map((p) => this.summary(p, courses.find((c) => c.courseId === p.courseId) ?? null));
  }

  async mineInCourse(studentId: string, courseId: string) {
    const p =
      (await this.progress.findOne({ studentId, courseId })) ??
      new this.progress({ studentId, courseId });
    return this.summary(p, await this.courses.findOne({ courseId }));
  }

  async ofCourse(courseId: string) {
    const course = await this.courses.findOne({ courseId });
    const list = await this.progress.find({ courseId });
    return list.map((p) => this.summary(p, course));
  }
}
