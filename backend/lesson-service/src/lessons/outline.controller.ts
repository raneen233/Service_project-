import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { LessonsService } from './lessons.service.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

/** Public on purpose (titles only), so the frontend can build an ISR page without a login. */
@Controller('lessons/outline')
@UseInterceptors(LoggingInterceptor)
export class OutlineController {
  constructor(private readonly lessons: LessonsService) {}

  @Get()
  outline() { return this.lessons.outline(); }
}
