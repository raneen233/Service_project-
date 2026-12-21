# Member 2: lesson, qa

## 1. Overview
TODO: purpose of each service.

## 2. Architecture
```mermaid
flowchart LR
  FE[Next.js] --> GW[API Gateway]
  GW --> lesson[lesson]
  lesson --> lesson_db[(lesson_db)]
  lesson --> enrollment[enrollment]
  lesson --> progress[progress]
  GW --> qa[qa]
  qa --> qa_db[(qa_db)]
  qa --> lesson[lesson]
```

## 3. API endpoints
### lesson
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /lessons | TODO | TODO |
| GET | /lessons | TODO | TODO |
| GET | /lessons/:id | TODO | TODO |
| PATCH | /lessons/:id | TODO | TODO |
| DELETE | /lessons/:id | TODO | TODO |
| GET | /lessons/outline | TODO | TODO |
### qa
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /questions | TODO | TODO |
| GET | /questions | TODO | TODO |
| GET | /questions/:id | TODO | TODO |
| DELETE | /questions/:id | TODO | TODO |
| POST | /questions/:id/answers | TODO | TODO |
| GET | /questions/:id/answers | TODO | TODO |
| GET | /questions/:id/answers/wait | TODO | TODO |

## 4. Database schemas
`backend/lesson-service/src/lessons/lesson.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LessonDocument = HydratedDocument<Lesson>;

@Schema({ timestamps: true })
export class Lesson {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) content: string;
  @Prop() videoUrl?: string;
  @Prop({ required: true }) order: number;
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);
```
`backend/qa-service/src/qa/answer.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AnswerDocument = HydratedDocument<Answer>;

@Schema({ timestamps: true })
export class Answer {
  @Prop({ required: true, index: true }) questionId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true }) text: string;
  createdAt?: Date; // added automatically by timestamps
}

export const AnswerSchema = SchemaFactory.createForClass(Answer);
```
`backend/qa-service/src/qa/question.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type QuestionDocument = HydratedDocument<Question>;

@Schema({ timestamps: true })
export class Question {
  @Prop({ required: true, index: true }) lessonId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true }) text: string;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
```

## 5. Real-time feature
Method: Long polling. TODO: why chosen, event flow, how to test.

## 6. Pages and rendering
/lessons, /lessons/[id] (SSR), Q&A board (CSR), /lesson-guide (SSG), /lesson-outline (ISR)
TODO: reason for each.

## 7. NestJS components
- `backend/lesson-service/src/app.module.ts`
- `backend/lesson-service/src/common/jwt-auth.guard.ts`
- `backend/lesson-service/src/common/logging.interceptor.ts`
- `backend/lesson-service/src/common/parse-object-id.pipe.ts`
- `backend/lesson-service/src/common/roles.guard.ts`
- `backend/lesson-service/src/lessons/create-lesson.dto.ts`
- `backend/lesson-service/src/lessons/lessons.controller.ts`
- `backend/lesson-service/src/lessons/lessons.module.ts`
- `backend/lesson-service/src/lessons/lessons.service.ts`
- `backend/lesson-service/src/lessons/outline.controller.ts`
- `backend/lesson-service/src/lessons/update-lesson.dto.ts`
- `backend/qa-service/src/app.module.ts`
- `backend/qa-service/src/common/jwt-auth.guard.ts`
- `backend/qa-service/src/common/logging.interceptor.ts`
- `backend/qa-service/src/common/parse-object-id.pipe.ts`
- `backend/qa-service/src/common/roles.guard.ts`
- `backend/qa-service/src/qa/create-answer.dto.ts`
- `backend/qa-service/src/qa/create-question.dto.ts`
- `backend/qa-service/src/qa/qa.controller.ts`
- `backend/qa-service/src/qa/qa.module.ts`
- `backend/qa-service/src/qa/qa.service.ts`
- `backend/qa-service/src/qa/wait-answers.dto.ts`

## 8. Integration with teammates
TODO: which calls, when, and what happens if the other service is down.

## 9. Deployment
| Service | Platform | URL | Environment variables |
|---|---|---|---|
| lesson | TODO | TODO | ENROLLMENT_SERVICE_URL, INTERNAL_KEY, JWT_SECRET, MONGO_URI, PORT, PROGRESS_SERVICE_URL |
| qa | TODO | TODO | JWT_SECRET, LESSON_SERVICE_URL, MONGO_URI, PORT |
| frontend | TODO | TODO | API_URL, ASSIGNMENT_URL, ENROLLMENT_URL, LESSON_URL, LIVE_SESSION_URL, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CHAT_URL, NEXT_PUBLIC_ENROLLMENT_URL, NEXT_PUBLIC_NOTIFICATION_URL, NEXT_PUBLIC_PAYMENT_URL, NEXT_PUBLIC_PROGRESS_URL, NEXT_PUBLIC_QA_URL, NOTIFICATION_URL, PAYMENT_URL, PROGRESS_URL, QUIZ_URL |

## 10. Run, test and screenshots
    cd backend/lesson-service && npm install && npm run start:dev
    cd backend/qa-service && npm install && npm run start:dev

TODO: test steps and screenshots.
