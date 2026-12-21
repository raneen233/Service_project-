import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { Enrollment, EnrollmentSchema } from './enrollment.schema.js';
import { ProcessedEvent, ProcessedEventSchema } from './processed-event.schema.js';
import { EnrollmentsController } from './enrollments.controller.js';
import { CourseEnrollmentsController } from './course-enrollments.controller.js';
import { WebhooksController } from './webhooks.controller.js';
import { EnrollmentsService } from './enrollments.service.js';
import { CourseClient } from './course.client.js';
import { NotificationClient } from './notification.client.js';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: ProcessedEvent.name, schema: ProcessedEventSchema },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get<string>('JWT_SECRET') }),
    }),
  ],
  controllers: [WebhooksController, EnrollmentsController, CourseEnrollmentsController],
  providers: [EnrollmentsService, CourseClient, NotificationClient, WebhookSignatureGuard],
})
export class EnrollmentsModule {}
