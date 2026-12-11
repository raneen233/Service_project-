import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './create-session.dto';
import { UpdateSessionDto } from './update-session.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { LoggingInterceptor } from '../common/logging.interceptor';

@Controller('sessions')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard, RolesGuard)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post()
  @Roles('instructor')
  create(@Body() dto: CreateSessionDto) { return this.sessionsService.create(dto); }

  @Get()
  findAll(@Query('courseId') courseId?: string) { return this.sessionsService.findAll(courseId); }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) { return this.sessionsService.findOne(id); }

  @Patch(':id')
  @Roles('instructor')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateSessionDto) {
    return this.sessionsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('instructor')
  remove(@Param('id', ParseObjectIdPipe) id: string) { return this.sessionsService.remove(id); }
}