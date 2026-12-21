import { Controller, ForbiddenException, Get, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { ChatAccessService } from './chat-access.service.js';
import { MessagesService } from './messages.service.js';
import { GetMessagesDto } from './get-messages.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('messages')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
    private readonly access: ChatAccessService,
  ) {}

  @Get()
  async findByCourse(@Query() query: GetMessagesDto, @Req() req: { user?: { userId: string; role?: string } }) {
    // the history is protected by the same rule as the live room
    if (!(await this.access.canAccess(req.user, query.courseId))) {
      throw new ForbiddenException('Not enrolled in this course');
    }
    return this.messagesService.findByCourse(query.courseId, query.limit);
  }
}