import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseInterceptors } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles, TEACHER } from '../common/auth';
import { LoggingInterceptor } from '../common/logging.interceptor';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { CreateQuizDto, SubmitQuizDto, UpdateQuizDto } from './dto/quiz.dto';
import { QuizService } from './quiz.service';

@Controller('quizzes')
@UseInterceptors(LoggingInterceptor)
export class QuizController {
  constructor(private readonly service: QuizService) {}

  @Post() @Roles(...TEACHER)
  create(@Body() dto: CreateQuizDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Get()
  findAll(@Query('courseId') courseId?: string) {
    return this.service.findAll(courseId);
  }

  @Get('student/:studentId/attempts')
  attemptsOfStudent(@Param('studentId') studentId: string, @CurrentUser() user: AuthUser) {
    return this.service.attemptsOfStudent(studentId, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.findOne(id, user);
  }

  @Patch(':id') @Roles(...TEACHER)
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateQuizDto, @CurrentUser() user: AuthUser) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id') @Roles(...TEACHER)
  remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.remove(id, user);
  }

  @Post(':id/submit') @Roles('student')
  submit(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: SubmitQuizDto, @CurrentUser() user: AuthUser) {
    return this.service.submit(id, dto, user);
  }

  @Get(':id/my-attempt') @Roles('student')
  myAttempt(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.myAttempt(id, user);
  }

  @Get(':id/attempts') @Roles(...TEACHER)
  attempts(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.attemptsOfQuiz(id, user);
  }
}