import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { LessonsService } from './lessons.service.js';
import { CreateLessonDto } from './create-lesson.dto.js';
import { UpdateLessonDto } from './update-lesson.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('lessons')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard, RolesGuard)
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Post()
  @Roles('instructor')
  create(@Body() dto: CreateLessonDto) { return this.lessonsService.create(dto); }

  @Get()
  findByCourse(@Query('courseId') courseId?: string) { return this.lessonsService.findByCourse(courseId); }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.lessonsService.findOneForUser(id, req.user);
  }

  @Patch(':id')
  @Roles('instructor')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateLessonDto) {
    return this.lessonsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('instructor')
  remove(@Param('id', ParseObjectIdPipe) id: string) { return this.lessonsService.remove(id); }
}