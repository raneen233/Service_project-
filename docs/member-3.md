# Member 3: enrollment, payment

## 1. Overview
TODO: purpose of each service.

## 2. Architecture
```mermaid
flowchart LR
  FE[Next.js] --> GW[API Gateway]
  GW --> enrollment[enrollment]
  enrollment --> enrollment_db[(enrollment_db)]
  enrollment --> course[course]
  enrollment --> notification[notification]
  GW --> payment[payment]
  payment --> payment_db[(payment_db)]
  payment --> course[course]
  payment --> enrollment[enrollment]
```

## 3. API endpoints
### enrollment
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| GET | /courses/:courseId/enrollments | TODO | TODO |
| GET | /enrollments/check | TODO | TODO |
| POST | /enrollments | TODO | TODO |
| GET | /enrollments/me | TODO | TODO |
| GET | /enrollments/stats | TODO | TODO |
| GET | /enrollments/:id | TODO | TODO |
| DELETE | /enrollments/:id | TODO | TODO |
| POST | /enrollments/webhooks/payment | TODO | TODO |
### payment
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /payments/checkout | TODO | TODO |
| GET | /payments/me | TODO | TODO |
| GET | /payments/:id | TODO | TODO |
| POST | /payments/:id/simulate | TODO | TODO |
| POST | /payments/:id/resend-webhook | TODO | TODO |

## 4. Database schemas
`backend/enrollment-service/src/enrollments/enrollment.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type EnrollmentDocument = HydratedDocument<Enrollment>;

@Schema({ timestamps: true })
export class Enrollment {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true, enum: ['active', 'cancelled'], default: 'active' }) status: string;
  @Prop({ required: true, enum: ['free', 'paid'] }) source: string;
  @Prop() paymentId?: string;
}

export const EnrollmentSchema = SchemaFactory.createForClass(Enrollment);
// A student can be enrolled in a course only once
EnrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });
```
`backend/enrollment-service/src/enrollments/processed-event.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProcessedEventDocument = HydratedDocument<ProcessedEvent>;

/** Every webhook event already handled. Used to ignore duplicates (idempotency). */
@Schema({ timestamps: true })
export class ProcessedEvent {
  @Prop({ required: true, unique: true }) eventId: string;
  @Prop({ required: true }) type: string;
  @Prop({ required: true }) paymentId: string;
}

export const ProcessedEventSchema = SchemaFactory.createForClass(ProcessedEvent);
```
`backend/payment-service/src/payments/payment.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentDocument = HydratedDocument<Payment>;

@Schema({ timestamps: true })
export class Payment {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true, min: 0 }) amount: number;
  @Prop({ required: true }) currency: string;
  @Prop({ required: true, enum: ['pending', 'succeeded', 'failed'], default: 'pending' }) status: string;
  @Prop() completedAt?: Date;

  // Webhook delivery record: evidence that the event was pushed to the Enrollment service
  @Prop() webhookEventId?: string;
  @Prop({ default: false }) webhookDelivered: boolean;
  @Prop({ default: 0 }) webhookAttempts: number;
  @Prop() webhookDeliveredAt?: Date;
  @Prop() webhookLastError?: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
```

## 5. Real-time feature
Method: Webhooks. TODO: why chosen, event flow, how to test.

## 6. Pages and rendering
/popular-courses (ISR), /checkout/[courseId] (CSR), /payments/[id], /my-enrollments (SSR), /payment-help (SSG)
TODO: reason for each.

## 7. NestJS components
- `backend/enrollment-service/src/app.module.ts`
- `backend/enrollment-service/src/common/jwt-auth.guard.ts`
- `backend/enrollment-service/src/common/logging.interceptor.ts`
- `backend/enrollment-service/src/common/parse-object-id.pipe.ts`
- `backend/enrollment-service/src/common/roles.guard.ts`
- `backend/enrollment-service/src/common/webhook-signature.guard.ts`
- `backend/enrollment-service/src/enrollments/check-enrollment.dto.ts`
- `backend/enrollment-service/src/enrollments/course-enrollments.controller.ts`
- `backend/enrollment-service/src/enrollments/create-enrollment.dto.ts`
- `backend/enrollment-service/src/enrollments/enrollment-stats.dto.ts`
- `backend/enrollment-service/src/enrollments/enrollments.controller.ts`
- `backend/enrollment-service/src/enrollments/enrollments.module.ts`
- `backend/enrollment-service/src/enrollments/enrollments.service.ts`
- `backend/enrollment-service/src/enrollments/payment-webhook.dto.ts`
- `backend/enrollment-service/src/enrollments/webhooks.controller.ts`
- `backend/payment-service/src/app.module.ts`
- `backend/payment-service/src/common/jwt-auth.guard.ts`
- `backend/payment-service/src/common/logging.interceptor.ts`
- `backend/payment-service/src/common/parse-object-id.pipe.ts`
- `backend/payment-service/src/common/roles.guard.ts`
- `backend/payment-service/src/payments/create-checkout.dto.ts`
- `backend/payment-service/src/payments/payments.controller.ts`
- `backend/payment-service/src/payments/payments.module.ts`
- `backend/payment-service/src/payments/payments.service.ts`
- `backend/payment-service/src/payments/simulate-payment.dto.ts`

## 8. Integration with teammates
TODO: which calls, when, and what happens if the other service is down.

## 9. Deployment
| Service | Platform | URL | Environment variables |
|---|---|---|---|
| enrollment | TODO | TODO | COURSE_SERVICE_URL, INTERNAL_KEY, JWT_SECRET, MONGO_URI, NOTIFICATION_URL, PORT, TEST_COURSE_PRICE, WEBHOOK_SECRET |
| payment | TODO | TODO | COURSE_SERVICE_URL, CURRENCY, ENROLLMENT_WEBHOOK_URL, JWT_SECRET, MONGO_URI, PORT, TEST_COURSE_PRICE, WEBHOOK_SECRET |
| frontend | TODO | TODO | API_URL, ASSIGNMENT_URL, ENROLLMENT_URL, LESSON_URL, LIVE_SESSION_URL, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CHAT_URL, NEXT_PUBLIC_ENROLLMENT_URL, NEXT_PUBLIC_NOTIFICATION_URL, NEXT_PUBLIC_PAYMENT_URL, NEXT_PUBLIC_PROGRESS_URL, NEXT_PUBLIC_QA_URL, NOTIFICATION_URL, PAYMENT_URL, PROGRESS_URL, QUIZ_URL |

## 10. Run, test and screenshots
    cd backend/enrollment-service && npm install && npm run start:dev
    cd backend/payment-service && npm install && npm run start:dev

TODO: test steps and screenshots.
