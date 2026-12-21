# Member 6: progress, notification

## 1. Overview
TODO: purpose of each service.

## 2. Architecture
```mermaid
flowchart LR
  FE[Next.js] --> GW[API Gateway]
  GW --> progress[progress]
  progress --> progress_db[(progress_db)]
  progress --> assignment[assignment]
  progress --> notification[notification]
  progress --> quiz[quiz]
  GW --> notification[notification]
  notification --> notification_db[(notification_db)]
```

## 3. API endpoints
### progress
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| PUT | /progress/courses/:courseId/lessons | TODO | TODO |
| POST | /progress/me/:courseId/lessons/:lessonId | TODO | TODO |
| DELETE | /progress/me/:courseId/lessons/:lessonId | TODO | TODO |
| POST | /progress/scores | TODO | TODO |
| GET | /progress/leaderboard | TODO | TODO |
| POST | /progress/me/sync | TODO | TODO |
| GET | /progress/me | TODO | TODO |
| GET | /progress/me/:courseId | TODO | TODO |
| GET | /progress/courses/:courseId | TODO | TODO |
### notification
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /notifications | TODO | TODO |
| GET (SSE) | /notifications/stream | TODO | TODO |
| GET | /notifications/me | TODO | TODO |
| PATCH | /notifications/me/read-all | TODO | TODO |
| PATCH | /notifications/:id/read | TODO | TODO |
| DELETE | /notifications/:id | TODO | TODO |

## 4. Database schemas
`backend/progress-service/src/progress/schemas/progress.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// list of lesson ids of each course (set by the instructor or by the Lesson service)
@Schema()
export class CourseLessons {
  @Prop({ required: true, unique: true }) courseId: string;
  @Prop({ type: [String], default: [] }) lessonIds: string[];
}
export type CourseLessonsDocument = HydratedDocument<CourseLessons>;
export const CourseLessonsSchema = SchemaFactory.createForClass(CourseLessons);

@Schema({ timestamps: true })
export class Progress {
  @Prop({ required: true }) studentId: string;
  @Prop({ required: true }) courseId: string;

  @Prop({
    type: [{ _id: false, lessonId: String, completedAt: { type: Date, default: Date.now } }],
    default: [],
  })
  completedLessons: { lessonId: string; completedAt: Date }[];

  @Prop({
    type: [
      {
        _id: false,
        type: { type: String, enum: ['quiz', 'assignment'], required: true },
        refId: { type: String, required: true },
        score: { type: Number, required: true, min: 0 },
        maxScore: { type: Number, required: true, min: 1 },
        date: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  scores: { type: string; refId: string; score: number; maxScore: number; date: Date }[];
}
export type ProgressDocument = HydratedDocument<Progress>;
export const ProgressSchema = SchemaFactory.createForClass(Progress);
// one progress document per student per course
ProgressSchema.index({ studentId: 1, courseId: 1 }, { unique: true });
```
`backend/notification-service/src/notifications/schemas/notification.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const NOTIFICATION_TYPES = ['general', 'course', 'quiz', 'assignment', 'payment', 'live', 'progress'];

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, trim: true, maxlength: 150 }) title: string;
  @Prop({ required: true, trim: true, maxlength: 1000 }) message: string;
  @Prop({ enum: NOTIFICATION_TYPES, default: 'general' }) type: string;
  @Prop({ default: false }) read: boolean;
}
export type NotificationDocument = HydratedDocument<Notification>;
export const NotificationSchema = SchemaFactory.createForClass(Notification);
```

## 5. Real-time feature
Method: SSE (notifications). TODO: why chosen, event flow, how to test.

## 6. Pages and rendering
/top-learners (ISR), /my-progress (SSR), /notifications (CSR), /how-progress-works (SSG)
TODO: reason for each.

## 7. NestJS components
- `backend/progress-service/src/app.module.ts`
- `backend/progress-service/src/common/auth.ts`
- `backend/progress-service/src/common/course-id.pipe.ts`
- `backend/progress-service/src/common/logging.interceptor.ts`
- `backend/progress-service/src/progress/dto/progress.dto.ts`
- `backend/progress-service/src/progress/progress.controller.ts`
- `backend/progress-service/src/progress/progress.module.ts`
- `backend/progress-service/src/progress/progress.service.ts`
- `backend/notification-service/src/app.module.ts`
- `backend/notification-service/src/common/auth.ts`
- `backend/notification-service/src/common/logging.interceptor.ts`
- `backend/notification-service/src/common/parse-object-id.pipe.ts`
- `backend/notification-service/src/notifications/dto/notification.dto.ts`
- `backend/notification-service/src/notifications/notification-stream.service.ts`
- `backend/notification-service/src/notifications/notifications.controller.ts`
- `backend/notification-service/src/notifications/notifications.module.ts`
- `backend/notification-service/src/notifications/notifications.service.ts`

## 8. Integration with teammates
TODO: which calls, when, and what happens if the other service is down.

## 9. Deployment
| Service | Platform | URL | Environment variables |
|---|---|---|---|
| progress | TODO | TODO | ASSIGNMENT_SERVICE_URL, INTERNAL_KEY, JWT_SECRET, MONGO_URI, NOTIFICATION_URL, PORT, QUIZ_SERVICE_URL |
| notification | TODO | TODO | INTERNAL_KEY, JWT_SECRET, MONGO_URI, PORT |
| frontend | TODO | TODO | API_URL, ASSIGNMENT_URL, ENROLLMENT_URL, LESSON_URL, LIVE_SESSION_URL, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CHAT_URL, NEXT_PUBLIC_ENROLLMENT_URL, NEXT_PUBLIC_NOTIFICATION_URL, NEXT_PUBLIC_PAYMENT_URL, NEXT_PUBLIC_PROGRESS_URL, NEXT_PUBLIC_QA_URL, NOTIFICATION_URL, PAYMENT_URL, PROGRESS_URL, QUIZ_URL |

## 10. Run, test and screenshots
    cd backend/progress-service && npm install && npm run start:dev
    cd backend/notification-service && npm install && npm run start:dev

TODO: test steps and screenshots.
