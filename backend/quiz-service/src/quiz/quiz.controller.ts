import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Sse,
} from '@nestjs/common';
import { AuthUser, CurrentUser, Public, Roles, TEACHER } from '../common/auth';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import {
  AnswerDto, CreateQuizDto, ListQuizzesQuery, SubmitQuizDto, UpdateQuizDto,
} from './dto/quiz.dto';
import { QuizService } from './quiz.service';

@Controller('quizzes')
export class QuizController {
  constructor(private readonly service: QuizService) {}

  @Post() @Roles(...TEACHER)
  create(@Body() dto: CreateQuizDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Public() @Get()
  findAll(@Query() q: ListQuizzesQuery) {
    return this.service.findAll(q.courseId, q.page, q.limit, q.courseIds);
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
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateQuizDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id') @Roles(...TEACHER)
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }

  // ----- taking a quiz -----
  @Post(':id/start') @Roles('student')
  start(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.start(id, user);
  }

  @Put(':id/answers/:index') @Roles('student')
  answer(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('index', ParseIntPipe) index: number,
    @Body() dto: AnswerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.saveAnswer(id, index, dto.answer, user);
  }

  @Post(':id/submit') @Roles('student')
  submit(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: SubmitQuizDto, @CurrentUser() user: AuthUser) {
    return this.service.submit(id, dto, user);
  }

  @Get(':id/my-attempt') @Roles('student')
  myAttempt(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.myAttempt(id, user);
  }

  // ----- results -----
  @Get(':id/leaderboard')
  leaderboard(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.leaderboard(id);
  }

  @Sse(':id/leaderboard/stream')
  stream(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.stream(id);
  }

  @Get(':id/attempts') @Roles(...TEACHER)
  attempts(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.attemptsOfQuiz(id);
  }
}
