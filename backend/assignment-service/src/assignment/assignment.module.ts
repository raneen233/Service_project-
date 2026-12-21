import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Assignment, AssignmentSchema } from './schemas/assignment.schema';
import { Submission, SubmissionSchema } from './schemas/submission.schema';
import { AssignmentController } from './assignment.controller';
import { AssignmentService } from './assignment.service';
import { CourseAccessClient } from './course-access.client';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Assignment.name, schema: AssignmentSchema },
    { name: Submission.name, schema: SubmissionSchema },
  ])],
  controllers: [AssignmentController],
  providers: [AssignmentService, CourseAccessClient],
})
export class AssignmentModule {}
