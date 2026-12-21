import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles, TEACHER } from '../common/auth';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import {
  CreateAssignmentDto, GradeSubmissionDto, SubmitAssignmentDto, UpdateAssignmentDto,
} from './dto/assignment.dto';
import { AssignmentService } from './assignment.service';

@Controller('assignments')
export class AssignmentController {
  constructor(private readonly service: AssignmentService) {}

  @Post() @Roles(...TEACHER)
  create(@Body() dto: CreateAssignmentDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Get()
  findAll(@Query('courseId') courseId?: string) {
    return this.service.findAll(courseId);
  }

  @Get('student/:studentId/submissions')
  submissionsOfStudent(@Param('studentId') studentId: string, @CurrentUser() user: AuthUser) {
    return this.service.submissionsOfStudent(studentId, user);
  }

  @Patch('submissions/:submissionId/grade') @Roles(...TEACHER)
  grade(
    @Param('submissionId', ParseObjectIdPipe) submissionId: string,
    @Body() dto: GradeSubmissionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.grade(submissionId, dto, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id') @Roles(...TEACHER)
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateAssignmentDto, @CurrentUser() user: AuthUser) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id') @Roles(...TEACHER)
  remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.remove(id, user);
  }

  @Post(':id/submissions') @Roles('student')
  submit(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: SubmitAssignmentDto, @CurrentUser() user: AuthUser) {
    return this.service.submit(id, dto, user);
  }

  @Get(':id/submissions/me') @Roles('student')
  mySubmission(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.mySubmission(id, user);
  }

  @Get(':id/submissions') @Roles(...TEACHER)
  submissions(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.submissionsOfAssignment(id, user);
  }
}
