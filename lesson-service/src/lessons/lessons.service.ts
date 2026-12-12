import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lesson, LessonDocument } from './lesson.schema';
import { CreateLessonDto } from './create-lesson.dto';
import { UpdateLessonDto } from './update-lesson.dto';
import { EnrollmentClient } from './enrollment.client';

@Injectable()
export class LessonsService {
  constructor(
    @InjectModel(Lesson.name) private model: Model<LessonDocument>,
    private readonly enrollmentClient: EnrollmentClient,
  ) {}

  create(dto: CreateLessonDto) {
    return this.model.create(dto);
  }

  // list shows titles only; the content is protected
  findByCourse(courseId?: string) {
    return this.model.find(courseId ? { courseId } : {}).select('-content').sort({ order: 1 }).exec();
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
    const lesson = await this.model.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!lesson) throw new NotFoundException('Lesson not found');
    return lesson;
  }

  async remove(id: string) {
    const lesson = await this.model.findByIdAndDelete(id).exec();
    if (!lesson) throw new NotFoundException('Lesson not found');
    return { deleted: true };
  }
}