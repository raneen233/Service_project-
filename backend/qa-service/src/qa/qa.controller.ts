import {
  Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { QaService } from './qa.service.js';
import { CreateQuestionDto } from './create-question.dto.js';
import { CreateAnswerDto } from './create-answer.dto.js';
import { WaitAnswersDto } from './wait-answers.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('questions')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard, RolesGuard)
export class QaController {
  constructor(private readonly qaService: QaService) {}

  @Post()
  createQuestion(@Body() dto: CreateQuestionDto, @Req() req: any) {
    return this.qaService.createQuestion(dto, req.user.userId, req.headers.authorization);
  }

  @Get()
  findQuestions(@Query('lessonId') lessonId?: string) {
    return this.qaService.findQuestions(lessonId);
  }

  @Get(':id')
  findQuestion(@Param('id', ParseObjectIdPipe) id: string) {
    return this.qaService.findQuestion(id);
  }

  @Delete(':id')
  @Roles('instructor')
  removeQuestion(@Param('id', ParseObjectIdPipe) id: string) {
    return this.qaService.removeQuestion(id);
  }

  @Post(':id/answers')
  createAnswer(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: CreateAnswerDto,
    @Req() req: any,
  ) {
    return this.qaService.createAnswer(id, dto, req.user.userId, req.headers.authorization);
  }

  @Get(':id/answers')
  findAnswers(@Param('id', ParseObjectIdPipe) id: string) {
    return this.qaService.findAnswers(id);
  }

  @Get(':id/answers/wait')
  waitForAnswers(@Param('id', ParseObjectIdPipe) id: string, @Query() query: WaitAnswersDto) {
    const since = query.since ? new Date(query.since) : new Date();
    return this.qaService.waitForAnswers(id, since);
  }
}