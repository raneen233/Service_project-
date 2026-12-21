import { Body, Controller, Delete, Get, Headers, Param, Post, Put, Query, UseInterceptors } from '@nestjs/common';
import { AuthUser, CurrentUser, Public, Roles } from '../common/auth';
import { CourseIdPipe } from '../common/course-id.pipe';
import { LoggingInterceptor } from '../common/logging.interceptor';
import { LeaderboardQueryDto, RecordScoreDto, SetLessonsDto } from './dto/progress.dto';
import { ProgressService } from './progress.service';

@Controller('progress')
@UseInterceptors(LoggingInterceptor)
export class ProgressController {
  constructor(private readonly service: ProgressService) {}

  @Put('courses/:courseId/lessons') @Roles('instructor', 'admin', 'service')
  setLessons(@Param('courseId', CourseIdPipe) courseId: string, @Body() dto: SetLessonsDto) {
    return this.service.setLessons(courseId, dto.lessonIds);
  }

  @Post('me/:courseId/lessons/:lessonId') @Roles('student')
  complete(@Param('courseId', CourseIdPipe) courseId: string, @Param('lessonId', CourseIdPipe) lessonId: string, @CurrentUser() user: AuthUser) {
    return this.service.completeLesson(user.id, courseId, lessonId);
  }

  @Delete('me/:courseId/lessons/:lessonId') @Roles('student')
  uncomplete(@Param('courseId', CourseIdPipe) courseId: string, @Param('lessonId', CourseIdPipe) lessonId: string, @CurrentUser() user: AuthUser) {
    return this.service.uncompleteLesson(user.id, courseId, lessonId);
  }

  @Post('scores') @Roles('instructor', 'admin', 'service')
  recordScore(@Body() dto: RecordScoreDto) {
    return this.service.recordScore(dto);
  }

  // public on purpose: the ISR leaderboard page fetches it on the server without a user token
  @Get('leaderboard') @Public()
  leaderboard(@Query() q: LeaderboardQueryDto) {
    return this.service.leaderboard(q.limit);
  }

  @Post('me/sync') @Roles('student')
  sync(@CurrentUser() user: AuthUser, @Headers('authorization') bearer: string) {
    return this.service.syncScores(user.id, bearer);
  }

  @Get('me') @Roles('student')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mine(user.id);
  }

  @Get('me/:courseId') @Roles('student')
  mineInCourse(@Param('courseId', CourseIdPipe) courseId: string, @CurrentUser() user: AuthUser) {
    return this.service.mineInCourse(user.id, courseId);
  }

  @Get('courses/:courseId') @Roles('instructor', 'admin', 'service')
  ofCourse(@Param('courseId', CourseIdPipe) courseId: string) {
    return this.service.ofCourse(courseId);
  }
}
