import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { LessonsService } from './lessons.service';
import { CreateLessonDto } from './create-lesson.dto';
import { UpdateLessonDto } from './update-lesson.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { LoggingInterceptor } from '../common/logging.interceptor';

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