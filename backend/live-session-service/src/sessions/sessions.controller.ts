import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { SessionsService } from './sessions.service.js';
import { CreateSessionDto } from './create-session.dto.js';
import { UpdateSessionDto } from './update-session.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { OptionalJwtGuard } from '../common/optional-jwt.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('sessions')
@UseInterceptors(LoggingInterceptor)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('instructor', 'admin')
  create(@Body() dto: CreateSessionDto, @Req() req: any) {
    return this.sessionsService.create(dto, req.user.userId);
  }

  // Public, but the meeting link is only included for instructors and enrolled students
  @Get()
  @UseGuards(OptionalJwtGuard)
  findAll(@Query('courseId') courseId: string | undefined, @Req() req: any) {
    return this.sessionsService.findAllForViewer(req.user, courseId);
  }

  @Get(':id')
  @UseGuards(OptionalJwtGuard)
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.sessionsService.findOneForViewer(id, req.user);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('instructor', 'admin')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateSessionDto) {
    return this.sessionsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('instructor', 'admin')
  remove(@Param('id', ParseObjectIdPipe) id: string) { return this.sessionsService.remove(id); }
}