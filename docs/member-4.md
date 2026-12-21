# Member 4: quiz, assignment

## 1. Overview
TODO: purpose of each service.

## 2. Architecture
```mermaid
flowchart LR
  FE[Next.js] --> GW[API Gateway]
  GW --> quiz[quiz]
  quiz --> quiz_db[(quiz_db)]
  quiz --> course[course]
  quiz --> enrollment[enrollment]
  GW --> assignment[assignment]
  assignment --> assignment_db[(assignment_db)]
  assignment --> course[course]
  assignment --> enrollment[enrollment]
```

## 3. API endpoints
### quiz
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /quizzes | TODO | TODO |
| GET | /quizzes | TODO | TODO |
| GET | /quizzes/student/:studentId/attempts | TODO | TODO |
| GET | /quizzes/:id | TODO | TODO |
| PATCH | /quizzes/:id | TODO | TODO |
| DELETE | /quizzes/:id | TODO | TODO |
| POST | /quizzes/:id/start | TODO | TODO |
| PUT | /quizzes/:id/answers/:index | TODO | TODO |
| POST | /quizzes/:id/submit | TODO | TODO |
| GET | /quizzes/:id/my-attempt | TODO | TODO |
| GET | /quizzes/:id/leaderboard | TODO | TODO |
| GET (SSE) | /quizzes/:id/leaderboard/stream | TODO | TODO |
| GET | /quizzes/:id/attempts | TODO | TODO |
### assignment
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /assignments | TODO | TODO |
| GET | /assignments | TODO | TODO |
| GET | /assignments/student/:studentId/submissions | TODO | TODO |
| PATCH | /assignments/submissions/:submissionId/grade | TODO | TODO |
| GET | /assignments/:id | TODO | TODO |
| PATCH | /assignments/:id | TODO | TODO |
| DELETE | /assignments/:id | TODO | TODO |
| POST | /assignments/:id/submissions | TODO | TODO |
| GET | /assignments/:id/submissions/me | TODO | TODO |
| GET | /assignments/:id/submissions | TODO | TODO |

## 4. Database schemas
`backend/quiz-service/src/quiz/schemas/attempt.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * One attempt = one student taking one quiz.
 * It is created when the student starts the quiz and finished when they submit
 * (or when the time is over), so the leaderboard can follow it live.
 */
@Schema({ timestamps: true })
export class Attempt {
  @Prop({ required: true }) quizId: string;
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true, index: true }) studentId: string;
  @Prop({ type: [Number], default: [] }) answers: number[]; // -1 = not answered yet
  @Prop({ default: 0 }) score: number;                      // number of correct answers
  @Prop({ required: true }) total: number;
  @Prop({ enum: ['in_progress', 'submitted'], default: 'in_progress' }) status: string;
  @Prop({ default: () => new Date() }) startedAt: Date;
  @Prop({ type: Date, default: null }) deadlineAt: Date | null; // null = no time limit
  @Prop({ type: Date, default: null }) submittedAt: Date | null;
}
export type AttemptDocument = HydratedDocument<Attempt>;
export const AttemptSchema = SchemaFactory.createForClass(Attempt);
// one attempt per student per quiz (the database itself refuses a second one)
AttemptSchema.index({ quizId: 1, studentId: 1 }, { unique: true });
```
`backend/quiz-service/src/quiz/schemas/quiz.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class Question {
  @Prop({ required: true }) text: string;
  @Prop({ type: [String], required: true }) options: string[];
  @Prop({ required: true }) correctIndex: number;
}
export const QuestionSchema = SchemaFactory.createForClass(Question);

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ default: 0 }) durationMinutes: number; // 0 = no time limit
  @Prop({ type: [QuestionSchema], default: [] }) questions: Question[];
  @Prop({ required: true }) createdBy: string;
}
export type QuizDocument = HydratedDocument<Quiz>;
export const QuizSchema = SchemaFactory.createForClass(Quiz);
```
`backend/assignment-service/src/assignment/schemas/assignment.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Assignment {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ default: '' }) description: string;
  @Prop({ required: true }) dueDate: Date;
  @Prop({ default: 100 }) maxScore: number;
  @Prop({ required: true }) createdBy: string;
}
export type AssignmentDocument = HydratedDocument<Assignment>;
export const AssignmentSchema = SchemaFactory.createForClass(Assignment);
```
`backend/assignment-service/src/assignment/schemas/submission.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Submission {
  @Prop({ required: true }) assignmentId: string;
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true, index: true }) studentId: string;
  @Prop({ required: true }) content: string;
  @Prop() fileUrl?: string;
  @Prop({ default: () => new Date() }) submittedAt: Date;
  @Prop({ enum: ['submitted', 'graded'], default: 'submitted' }) status: string;
  @Prop() score?: number;
  @Prop() feedback?: string;
  @Prop() gradedBy?: string;
}
export type SubmissionDocument = HydratedDocument<Submission>;
export const SubmissionSchema = SchemaFactory.createForClass(Submission);
// one submission per student per assignment
SubmissionSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });
```

## 5. Real-time feature
Method: SSE (leaderboard). TODO: why chosen, event flow, how to test.

## 6. Pages and rendering
/quizzes (ISR), /quizzes/[id], /assignments (CSR), /assignments/[id] (SSR), /quiz-guide (SSG)
TODO: reason for each.

## 7. NestJS components
- `backend/quiz-service/src/app.module.ts`
- `backend/quiz-service/src/common/auth.ts`
- `backend/quiz-service/src/common/logging.interceptor.ts`
- `backend/quiz-service/src/common/parse-object-id.pipe.ts`
- `backend/quiz-service/src/common/timing.interceptor.ts`
- `backend/quiz-service/src/quiz/dto/quiz.dto.ts`
- `backend/quiz-service/src/quiz/quiz.controller.ts`
- `backend/quiz-service/src/quiz/quiz.module.ts`
- `backend/quiz-service/src/quiz/quiz.service.ts`
- `backend/assignment-service/src/app.module.ts`
- `backend/assignment-service/src/assignment/assignment.controller.ts`
- `backend/assignment-service/src/assignment/assignment.module.ts`
- `backend/assignment-service/src/assignment/assignment.service.ts`
- `backend/assignment-service/src/assignment/dto/assignment.dto.ts`
- `backend/assignment-service/src/common/auth.ts`
- `backend/assignment-service/src/common/parse-object-id.pipe.ts`
- `backend/assignment-service/src/common/timing.interceptor.ts`

## 8. Integration with teammates
TODO: which calls, when, and what happens if the other service is down.

## 9. Deployment
| Service | Platform | URL | Environment variables |
|---|---|---|---|
| quiz | TODO | TODO | COURSE_SERVICE_URL, ENROLLMENT_SERVICE_URL, JWT_SECRET, MONGO_URI, PORT |
| assignment | TODO | TODO | COURSE_SERVICE_URL, ENROLLMENT_SERVICE_URL, JWT_SECRET, MONGO_URI, PORT |
| frontend | TODO | TODO | API_URL, ASSIGNMENT_URL, ENROLLMENT_URL, LESSON_URL, LIVE_SESSION_URL, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CHAT_URL, NEXT_PUBLIC_ENROLLMENT_URL, NEXT_PUBLIC_NOTIFICATION_URL, NEXT_PUBLIC_PAYMENT_URL, NEXT_PUBLIC_PROGRESS_URL, NEXT_PUBLIC_QA_URL, NOTIFICATION_URL, PAYMENT_URL, PROGRESS_URL, QUIZ_URL |

## 10. Run, test and screenshots
    cd backend/quiz-service && npm install && npm run start:dev
    cd backend/assignment-service && npm install && npm run start:dev

TODO: test steps and screenshots.
