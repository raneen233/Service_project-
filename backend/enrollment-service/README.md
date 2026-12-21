# Enrollment Service

Owns **who is enrolled in which course**. Port **3005**, database **`enrollment_db`**.

Other services never read this database. They ask through the API, mainly `GET /enrollments/check`.

## Real-time feature: webhooks (shared with payment-service)

When a payment finishes, the **Payment service pushes an HTTP POST (a webhook)** to this service right away. This service doesn't poll or ask "is it paid yet?". The event arrives as soon as it happens.

```
Student clicks "Enroll"     -> payment-service  POST /payments/checkout        (pending payment)
Student clicks "Pay"        -> payment-service  POST /payments/:id/simulate
                               payment-service ──signed webhook──▶ enrollment-service
                                                POST /enrollments/webhooks/payment
                               enrollment-service checks signature, ignores duplicates,
                               creates the enrollment, notifies the student
Lessons/Chat/Q&A/...        -> enrollment-service GET /enrollments/check  ->  { enrolled: true }
```

**Security:** each webhook carries `x-webhook-timestamp` and `x-webhook-signature: sha256=<HMAC>`. The HMAC is computed over `"<timestamp>.<raw body>"` with `WEBHOOK_SECRET`, which only the two services know. `WebhookSignatureGuard` recomputes it and rejects with `401` any request that is:
- missing the signature headers
- signed with the wrong secret
- older than 5 minutes (replay protection)

**Idempotency:** each event has an `eventId`. The `processedevents` collection has a unique index on it, so an event delivered twice is processed only once. The second delivery gets the answer `{ duplicate: true }`.

## API

| Method & route | Who | Guard | Purpose |
|---|---|---|---|
| `GET /enrollments/check?userId=&courseId=` | Teammates' services | none (service-to-service) | `{ enrolled: boolean }` |
| `GET /enrollments/stats[?courseId=]` | Anyone (frontend) | none (public counts only) | Students per course, most popular first: `[{ courseId, students }]`, or one course `{ courseId, students }` |
| `POST /enrollments/webhooks/payment` | Payment service | `WebhookSignatureGuard` | Receive payment events |
| `POST /enrollments` `{ courseId }` | Student | JWT + role `student` | Enroll in a **free** course |
| `GET /enrollments/me` | Logged-in user | JWT | "My courses" |
| `GET /enrollments/:id` | Owner or instructor | JWT | One enrollment |
| `DELETE /enrollments/:id` | Owner | JWT | Unenroll (status becomes `cancelled`) |
| `GET /courses/:courseId/enrollments` | Instructor | JWT + role `instructor` | Students in a course |

Webhook body (`PaymentWebhookDto`):
`{ eventId, type: "payment.succeeded" | "payment.failed", paymentId, userId, courseId, amount }`

## Data (`enrollment_db`)

- `enrollments`: userId, courseId, status (`active`/`cancelled`), source (`free`/`paid`), paymentId, timestamps. Unique index on (userId, courseId).
- `processedevents`: eventId (unique), type, paymentId. These are the webhooks already handled.

## NestJS building blocks

| Block | Where | Real job |
|---|---|---|
| Module | `EnrollmentsModule`, `AppModule` | Wires Mongo models, JWT, controllers, providers |
| Controllers | `EnrollmentsController`, `WebhooksController`, `CourseEnrollmentsController` | Routes above |
| Service | `EnrollmentsService` | Enrollment rules, webhook handling, idempotency |
| DTOs | `CreateEnrollmentDto`, `CheckEnrollmentDto`, `EnrollmentStatsDto`, `PaymentWebhookDto` | Validate input with class-validator |
| Pipes | global `ValidationPipe`, `ParseObjectIdPipe` | Reject bad bodies, queries and ids with `400` |
| Guards | `JwtAuthGuard`, `RolesGuard`, `WebhookSignatureGuard` | Login, roles, genuine webhooks |
| Interceptor | `LoggingInterceptor` | Logs each request and its duration |

## Integration with teammates

- **Called by:** lesson-service, chat-service, live-session-service, qa-service, through `GET /enrollments/check`. To turn it on, uncomment `ENROLLMENT_SERVICE_URL=http://localhost:3005` in their `.env`.
- **Calls:**
  - **Course** service, for the price (`GET /courses/:id`), when `COURSE_SERVICE_URL` is set. Until then `TEST_COURSE_PRICE` is used. This route is an assumption to confirm with the Course service owner.
  - **Notification** service (port 3008), after every enrollment. It sends `POST {NOTIFICATION_URL}/notifications` with header `x-internal-key: INTERNAL_KEY` and body `{ userIds: [userId], title, message, type: "payment" | "course" }`, which is the Notification service's real contract. If that service is down, the enrollment still succeeds and the failure is only logged. `INTERNAL_KEY` must be the team's shared key.
- **Used by the frontend** `frontend/enrollment-payment`: checkout (CSR), "My enrollments" (SSR) and the ISR course catalog (`/enrollments/stats`).

## Notes for the API gateway

The frontend reaches this service through the team's HTTP gateway. The gateway should:
- **Forward** `/enrollments` and `/enrollments/*` (except the two routes below) and `/courses/:courseId/enrollments` to `http://localhost:3005`, including the public `GET /enrollments/stats` used by the frontend. Keep the paths unchanged and pass the `Authorization` header through. This service checks the token itself.
- **Not expose** `GET /enrollments/check` or `POST /enrollments/webhooks/*`. They are only for other services, which call port 3005 directly. Through the gateway, anyone could look up who is enrolled where.
- **Not carry the webhook.** Payment sends it straight to `http://localhost:3005/enrollments/webhooks/payment`. If a gateway re-formatted the JSON body, its bytes would change and the HMAC signature check would reject it (`401`).

## Run

```
npm install
npm run start:dev
```

`.env` keys:
- `PORT`, `MONGO_URI`, `JWT_SECRET`: same secret as the other services
- `WEBHOOK_SECRET`: must equal the one in payment-service
- `TEST_COURSE_PRICE`
- `NOTIFICATION_URL` (`http://localhost:3008`) and `INTERNAL_KEY` (the team's shared service key)
- optional: `COURSE_SERVICE_URL`

**Test login token:** no Users & Auth service exists yet, so run `node scripts/make-token.mjs student` (or `instructor`). It prints a JWT signed with the shared `JWT_SECRET`.

## Tests and demo

- `npm run test:e2e` runs 12 tests on the webhook and the API, using the test database `enrollment_test_db`:
  - valid webhook enrolls the student
  - the student is notified using the Notification service's contract (checked against a stand-in server)
  - `/enrollments/stats` counts students per course
  - duplicate event is ignored
  - wrong signature, missing headers or an old timestamp gets `401`
  - `payment.failed` doesn't enroll
  - invalid body gets `400`
  - free enrollment of a paid course gets `400`
  - a student can't see the instructor's list (`403`)
- `node scripts/demo-flow.mjs` (with both services running) shows the whole flow step by step. Use it in the live demo.
