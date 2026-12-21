import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Course, CourseDocument } from './course.schema.js';
import { CreateCourseDto } from './create-course.dto.js';
import { UpdateCourseDto } from './update-course.dto.js';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name) private courseModel: Model<CourseDocument>,
    private readonly config: ConfigService,
  ) {}

  create(dto: CreateCourseDto, instructorId: string) {
    return this.courseModel.create({ ...dto, instructorId });
  }

  findAll() {
    return this.courseModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string) {
    const course = await this.courseModel.findById(id).exec();
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  // only the instructor who created the course can edit it
  async update(id: string, dto: UpdateCourseDto, userId: string) {
    const course = await this.findOne(id);
    if (course.instructorId !== userId) throw new ForbiddenException('Not your course');
    course.set(dto);
    return course.save();
  }

  // SHORT POLLING: combines the Enrollment and Review services' numbers
  async liveStats(id: string) {
    await this.findOne(id); // 404 if the course doesn't exist
    const enrollUrl = this.config.get<string>('ENROLLMENT_SERVICE_URL');
    const reviewUrl = this.config.get<string>('REVIEW_SERVICE_URL');
    const get = (url: string) =>
      fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

    const [enr, rev] = await Promise.all([
      get(`${enrollUrl}/enrollments/stats?courseId=${id}`), // { courseId, students }
      get(`${reviewUrl}/reviews/summary?courseId=${id}`),   // { average, count }
    ]);
    return {
      courseId: id,
      students: enr?.students ?? 0,
      average: rev?.average ?? 0,
      reviews: rev?.count ?? 0,
      serverTime: new Date(), // the page uses it for "Updated 3 seconds ago"
    };
  }
}