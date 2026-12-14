import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { Enrollment, EnrollmentSchema } from './enrollment.schema';
import { ProcessedEvent, ProcessedEventSchema } from './processed-event.schema';
import { EnrollmentsController } from './enrollments.controller';
import { CourseEnrollmentsController } from './course-enrollments.controller';
import { WebhooksController } from './webhooks.controller';
import { EnrollmentsService } from './enrollments.service';
import { CourseClient } from './course.client';
import { NotificationClient } from './notification.client';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard';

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
