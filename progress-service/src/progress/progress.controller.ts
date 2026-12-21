import { Body, Controller, Delete, Get, Param, Post, Put, UseInterceptors } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/auth';
import { LoggingInterceptor } from '../common/logging.interceptor';
import { RecordScoreDto, SetLessonsDto } from './dto/progress.dto';
import { ProgressService } from './progress.service';

@Controller('progress')
@UseInterceptors(LoggingInterceptor)
export class ProgressController {
  constructor(private readonly service: ProgressService) {}

  @Put('courses/:courseId/lessons') @Roles('instructor', 'admin', 'service')
  setLessons(@Param('courseId') courseId: string, @Body() dto: SetLessonsDto) {
    return this.service.setLessons(courseId, dto.lessonIds);
  }

  @Post('me/:courseId/lessons/:lessonId') @Roles('student')
  complete(@Param('courseId') courseId: string, @Param('lessonId') lessonId: string, @CurrentUser() user: AuthUser) {
    return this.service.completeLesson(user.id, courseId, lessonId);
  }

  @Delete('me/:courseId/lessons/:lessonId') @Roles('student')
  uncomplete(@Param('courseId') courseId: string, @Param('lessonId') lessonId: string, @CurrentUser() user: AuthUser) {
    return this.service.uncompleteLesson(user.id, courseId, lessonId);
  }

  @Post('scores') @Roles('instructor', 'admin', 'service')
  recordScore(@Body() dto: RecordScoreDto) {
    return this.service.recordScore(dto);
  }

  @Get('me') @Roles('student')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mine(user.id);
  }

  @Get('me/:courseId') @Roles('student')
  mineInCourse(@Param('courseId') courseId: string, @CurrentUser() user: AuthUser) {
    return this.service.mineInCourse(user.id, courseId);
  }

  @Get('courses/:courseId') @Roles('instructor', 'admin', 'service')
  ofCourse(@Param('courseId') courseId: string) {
    return this.service.ofCourse(courseId);
  }
}
