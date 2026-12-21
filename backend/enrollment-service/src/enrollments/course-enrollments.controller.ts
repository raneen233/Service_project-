import { Controller, Get, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

/** Instructor view: the students enrolled in a course. */
@Controller('courses')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard, RolesGuard)
export class CourseEnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get(':courseId/enrollments')
  @Roles('instructor')
  findByCourse(@Param('courseId') courseId: string) {
    return this.enrollmentsService.findByCourse(courseId);
  }
}
