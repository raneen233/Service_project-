import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lesson, LessonDocument } from './lesson.schema.js';
import { CreateLessonDto } from './create-lesson.dto.js';
import { UpdateLessonDto } from './update-lesson.dto.js';
import { EnrollmentClient } from './enrollment.client.js';
import { ProgressClient } from './progress.client.js';

@Injectable()
export class LessonsService {
  constructor(
    @InjectModel(Lesson.name) private model: Model<LessonDocument>,
    private readonly enrollmentClient: EnrollmentClient,
    private readonly progressClient: ProgressClient,
  ) {}

  async create(dto: CreateLessonDto) {
    const lesson = await this.model.create(dto);
    await this.progressClient.syncCourse(lesson.courseId); // Progress learns the new lesson count
    return lesson;
  }

  // list shows titles only; the content is protected
  findByCourse(courseId?: string) {
    return this.model.find(courseId ? { courseId } : {}).select('-content').sort({ order: 1 }).exec();
  }

  outline() {
    return this.model.find().select('courseId title order').sort({ courseId: 1, order: 1 }).exec();
  }

  async findOneForUser(id: string, user: { userId: string; role: string }) {
    const lesson = await this.model.findById(id).exec();
    if (!lesson) throw new NotFoundException('Lesson not found');
    if (user.role !== 'instructor') {
      const enrolled = await this.enrollmentClient.isEnrolled(user.userId, lesson.courseId);
      if (!enrolled) throw new ForbiddenException('Not enrolled in this course');
    }
    return lesson;
  }

  async update(id: string, dto: UpdateLessonDto) {
    const before = await this.model.findById(id).select('courseId').exec();
    const lesson = await this.model.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!lesson) throw new NotFoundException('Lesson not found');
    // If the lesson moved to another course, both courses' lists change
    if (before && before.courseId !== lesson.courseId) await this.progressClient.syncCourse(before.courseId);
    await this.progressClient.syncCourse(lesson.courseId);
    return lesson;
  }

  async remove(id: string) {
    const lesson = await this.model.findByIdAndDelete(id).exec();
    if (!lesson) throw new NotFoundException('Lesson not found');
    await this.progressClient.syncCourse(lesson.courseId);
    return { deleted: true };
  }
}