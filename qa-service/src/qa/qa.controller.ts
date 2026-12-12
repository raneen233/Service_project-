import {
  Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { QaService } from './qa.service';
import { CreateQuestionDto } from './create-question.dto';
import { CreateAnswerDto } from './create-answer.dto';
import { WaitAnswersDto } from './wait-answers.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { LoggingInterceptor } from '../common/logging.interceptor';

@Controller('questions')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard, RolesGuard)
export class QaController {
  constructor(private readonly qaService: QaService) {}

  @Post()
  createQuestion(@Body() dto: CreateQuestionDto, @Req() req: any) {
    return this.qaService.createQuestion(dto, req.user.userId);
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
    return this.qaService.createAnswer(id, dto, req.user.userId);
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