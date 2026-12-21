import {
  Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './create-enrollment.dto.js';
import { CheckEnrollmentDto } from './check-enrollment.dto.js';
import { EnrollmentStatsDto } from './enrollment-stats.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('enrollments')
@UseInterceptors(LoggingInterceptor)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  /**
   * Service-to-service route: teammates' services call it without a login token
   * (see EnrollmentClient in lesson-service and chat-service). Answers { enrolled: boolean }.
   */
  @Get('check')
  async check(@Query() query: CheckEnrollmentDto) {
    return { enrolled: await this.enrollmentsService.isEnrolled(query.userId, query.courseId) };
  }

  /** Free courses only. Paid courses go through the Payment service. */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('student')
  enroll(@Body() dto: CreateEnrollmentDto, @Req() req: any) {
    return this.enrollmentsService.enrollFree(req.user.userId, dto.courseId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: any) {
    return this.enrollmentsService.findMine(req.user.userId);
  }

  /**
   * Public: students enrolled per course (used by the ISR "Popular courses" page and the
   * "students enrolled" number on the course page). ?courseId= returns one course.
   */
  @Get('stats')
  stats(@Query() query: EnrollmentStatsDto) {
    return this.enrollmentsService.stats(query.courseId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.enrollmentsService.findOne(id, req.user);
  }

  /** Unenroll (the record is kept with status "cancelled"). */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  cancel(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.enrollmentsService.cancel(id, req.user.userId);
  }
}
