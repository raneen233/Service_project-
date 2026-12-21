# Member 1: course, review

## 1. Overview
TODO: purpose of each service.

## 2. Architecture
```mermaid
flowchart LR
  FE[Next.js] --> GW[API Gateway]
  GW --> course[course]
  course --> course_db[(course_db)]
  course --> enrollment[enrollment]
  course --> review[review]
  GW --> review[review]
  review --> review_db[(review_db)]
  review --> enrollment[enrollment]
```

## 3. API endpoints
### course
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /courses | TODO | TODO |
| GET | /courses | TODO | TODO |
| GET | /courses/:id | TODO | TODO |
| GET | /courses/:id/live-stats | TODO | TODO |
| PATCH | /courses/:id | TODO | TODO |
### review
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /reviews | TODO | TODO |
| GET | /reviews | TODO | TODO |
| GET | /reviews/summary | TODO | TODO |
| GET | /reviews/updates | TODO | TODO |
| PATCH | /reviews/:id | TODO | TODO |
| DELETE | /reviews/:id | TODO | TODO |

## 4. Database schemas
`backend/course-service/src/courses/course.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CourseDocument = HydratedDocument<Course>;

@Schema({ timestamps: true })
export class Course {
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) description: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, index: true }) instructorId: string;
  @Prop({ required: true, enum: ['Programming', 'Data', 'Security', 'Design'], index: true })
category: string;
@Prop({ required: true, min: 0, default: 0 }) lessons: number;
@Prop({ default: 'teal' }) color: string; // picks the card artwork colour: teal | amber | violet | coral
}

export const CourseSchema = SchemaFactory.createForClass(Course);
```
`backend/review-service/src/reviews/review.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: true })
export class Review {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop() comment?: string;
  @Prop({ default: 'Student' }) authorName: string;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
// one review per student per course
ReviewSchema.index({ courseId: 1, userId: 1 }, { unique: true });
```

## 5. Real-time feature
Method: Short polling. TODO: why chosen, event flow, how to test.

## 6. Pages and rendering
/ (ISR), /courses/[id] (SSR + CSR polling), /how-courses-work (SSG)
TODO: reason for each.

## 7. NestJS components
- `backend/course-service/src/app.module.ts`
- `backend/course-service/src/common/jwt-auth.guard.ts`
- `backend/course-service/src/common/logging.interceptor.ts`
- `backend/course-service/src/common/parse-object-id.pipe.ts`
- `backend/course-service/src/common/roles.guard.ts`
- `backend/course-service/src/courses/courses.controller.ts`
- `backend/course-service/src/courses/courses.module.ts`
- `backend/course-service/src/courses/courses.service.ts`
- `backend/course-service/src/courses/create-course.dto.ts`
- `backend/course-service/src/courses/update-course.dto.ts`
- `backend/review-service/src/app.module.ts`
- `backend/review-service/src/common/jwt-auth.guard.ts`
- `backend/review-service/src/common/logging.interceptor.ts`
- `backend/review-service/src/common/parse-object-id.pipe.ts`
- `backend/review-service/src/common/roles.guard.ts`
- `backend/review-service/src/reviews/course-query.dto.ts`
- `backend/review-service/src/reviews/create-review.dto.ts`
- `backend/review-service/src/reviews/reviews.controller.ts`
- `backend/review-service/src/reviews/reviews.module.ts`
- `backend/review-service/src/reviews/reviews.service.ts`
- `backend/review-service/src/reviews/update-review.dto.ts`
- `backend/review-service/src/reviews/updates-query.dto.ts`

## 8. Integration with teammates
TODO: which calls, when, and what happens if the other service is down.

## 9. Deployment
| Service | Platform | URL | Environment variables |
|---|---|---|---|
| course | TODO | TODO | ENROLLMENT_SERVICE_URL, JWT_SECRET, MONGO_URI, PORT, REVIEW_SERVICE_URL |
| review | TODO | TODO | ENROLLMENT_SERVICE_URL, JWT_SECRET, MONGO_URI, PORT |
| frontend | TODO | TODO | API_URL, ASSIGNMENT_URL, ENROLLMENT_URL, LESSON_URL, LIVE_SESSION_URL, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CHAT_URL, NEXT_PUBLIC_ENROLLMENT_URL, NEXT_PUBLIC_NOTIFICATION_URL, NEXT_PUBLIC_PAYMENT_URL, NEXT_PUBLIC_PROGRESS_URL, NEXT_PUBLIC_QA_URL, NOTIFICATION_URL, PAYMENT_URL, PROGRESS_URL, QUIZ_URL |

## 10. Run, test and screenshots
    cd backend/course-service && npm install && npm run start:dev
    cd backend/review-service && npm install && npm run start:dev

TODO: test steps and screenshots.
