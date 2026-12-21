import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { Question, QuestionSchema } from './question.schema.js';
import { Answer, AnswerSchema } from './answer.schema.js';
import { QaController } from './qa.controller.js';
import { QaService } from './qa.service.js';
import { LessonAccessClient } from './lesson-access.client.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Question.name, schema: QuestionSchema },
      { name: Answer.name, schema: AnswerSchema },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get<string>('JWT_SECRET') }),
    }),
  ],
  controllers: [QaController],
  providers: [QaService, LessonAccessClient],
})
export class QaModule {}