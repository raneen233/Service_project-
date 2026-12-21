import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Attempt, AttemptSchema } from './schemas/attempt.schema';
import { Quiz, QuizSchema } from './schemas/quiz.schema';
import { QuizController } from './quiz.controller';
import { QuizService } from './quiz.service';
import { CourseAccessClient } from './course-access.client';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Quiz.name, schema: QuizSchema },
    { name: Attempt.name, schema: AttemptSchema },
  ])],
  controllers: [QuizController],
  providers: [QuizService, CourseAccessClient],
})
export class QuizModule {}
