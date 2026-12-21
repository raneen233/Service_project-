import { Controller, Get, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { GetMessagesDto } from './get-messages.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { LoggingInterceptor } from '../common/logging.interceptor';

@Controller('messages')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  findByCourse(@Query() query: GetMessagesDto) {
    return this.messagesService.findByCourse(query.courseId, query.limit);
  }
}