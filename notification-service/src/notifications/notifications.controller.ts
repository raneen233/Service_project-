import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseInterceptors,
} from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/auth';
import { LoggingInterceptor } from '../common/logging.interceptor';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { ListNotificationsDto, SendNotificationDto } from './dto/notification.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseInterceptors(LoggingInterceptor)
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Post() @Roles('instructor', 'admin', 'service')
  send(@Body() dto: SendNotificationDto) {
    return this.service.send(dto);
  }

  @Get('me') @Roles('student', 'instructor', 'admin')
  mine(@CurrentUser() user: AuthUser, @Query() query: ListNotificationsDto) {
    return this.service.listMine(user.id, query);
  }

  // must stay above ':id/read'
  @Patch('me/read-all') @Roles('student', 'instructor', 'admin')
  readAll(@CurrentUser() user: AuthUser) {
    return this.service.readAll(user.id);
  }

  @Patch(':id/read') @Roles('student', 'instructor', 'admin')
  markRead(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.markRead(id, user.id);
  }

  @Delete(':id') @HttpCode(204) @Roles('student', 'instructor', 'admin')
  remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.remove(id, user.id);
  }
}
