import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './create-review.dto.js';
import { UpdateReviewDto } from './update-review.dto.js';
import { CourseQueryDto } from './course-query.dto.js';
import { UpdatesQueryDto } from './updates-query.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('reviews')
@UseInterceptors(LoggingInterceptor)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('student')
 create(@Body() dto: CreateReviewDto, @Req() req: any) {
  return this.reviewsService.create(dto, req.user);
}

  @Get()
  findByCourse(@Query() query: CourseQueryDto) {
    return this.reviewsService.findByCourse(query.courseId);
  }

  @Get('summary')
  summary(@Query() query: CourseQueryDto) {
    return this.reviewsService.summary(query.courseId);
  }

  // SHORT POLLING endpoint: only what changed since `since`, plus the current summary
  @Get('updates')
  updates(@Query() query: UpdatesQueryDto) {
    return this.reviewsService.updates(query.courseId, query.since);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('student')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateReviewDto,
    @Req() req: any,
  ) {
    return this.reviewsService.update(id, dto, req.user.userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('student')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.reviewsService.remove(id, req.user.userId);
  }
}