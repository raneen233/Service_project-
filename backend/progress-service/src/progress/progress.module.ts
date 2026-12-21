import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationClient } from './notification.client';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { TeammateClients } from './teammate.clients';
import {
  CourseLessons, CourseLessonsSchema, Progress, ProgressSchema,
} from './schemas/progress.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CourseLessons.name, schema: CourseLessonsSchema },
      { name: Progress.name, schema: ProgressSchema },
    ]),
  ],
  controllers: [ProgressController],
  providers: [ProgressService, NotificationClient, TeammateClients],
})
export class ProgressModule {}
