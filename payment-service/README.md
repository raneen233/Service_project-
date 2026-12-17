# Payment Service

Owns **payments**. Port **3006**, database **`payment_db`**.

Payments are **simulated**: there is no real provider and no real money. The frontend shows a fake checkout page with **Pay** and **Decline** buttons. Everything after that click is real: the payment is finalized and a **signed webhook** is pushed to the Enrollment service.

## Real-time feature: webhooks (sending side)

`WebhookSender` sends `POST {ENROLLMENT_WEBHOOK_URL}` as soon as a payment is finalized.

- **Body:**
  `{ eventId, type: "payment.succeeded" | "payment.failed", paymentId, userId, courseId, amount }`
- **Headers:**
  `x-webhook-timestamp`, and `x-webhook-signature: sha256=HMAC_SHA256(WEBHOOK_SECRET, "<timestamp>.<body>")`
- **Retries:** up to 3 attempts, waiting 1 s and then 2 s, when the receiver is down or answers 5xx. It doesn't retry on 4xx, because the request itself is wrong.
- **Delivery record:** each payment stores `webhookEventId`, `webhookDelivered`, `webhookAttempts`, `webhookDeliveredAt` and `webhookLastError`. This is visible proof in the database that the push happened.
- **Resend:** `POST /payments/:id/resend-webhook` sends the same event again with the same `eventId`. This shows the receiver ignoring duplicates, and lets you retry a failed delivery.

See `../enrollment-service/README.md` for the receiving side and the full flow diagram.

## API (all routes need a JWT)

| Method & route | Who | Purpose |
|---|---|---|
| `POST /payments/checkout` `{ courseId }` | Student | Create a **pending** payment. The price comes from the Course service, never from the browser. Clicking twice reuses the same pending payment. |
| `POST /payments/:id/simulate` `{ result: "success" \| "fail" }` | Owner | Finalize the payment, then push the webhook. Already finalized gives `409`. |
| `POST /payments/:id/resend-webhook` | Owner | Send the same event again |
| `GET /payments/me` | Logged-in user | Payment history |
| `GET /payments/:id` | Owner | One payment (receipt) |

## Data (`payment_db`)

`payments` holds:
- userId, courseId, amount, currency
- status (`pending` / `succeeded` / `failed`), completedAt
- the webhook delivery fields above, and timestamps

## NestJS building blocks

| Block | Where | Real job |
|---|---|---|
| Module | `PaymentsModule`, `AppModule` | Wires Mongo model, JWT, providers |
| Controller | `PaymentsController` | Routes above |
| Services | `PaymentsService`, `WebhookSender`, `CourseClient` | Payment rules; signing, sending and retrying webhooks; price lookup |
| DTOs | `CreateCheckoutDto`, `SimulatePaymentDto` | Input validation |
| Pipes | global `ValidationPipe`, `ParseObjectIdPipe` | `400` on bad bodies or ids |
| Guards | `JwtAuthGuard`, `RolesGuard` | Login, and only students pay |
| Interceptor | `LoggingInterceptor` | Logs each request and its duration |

## Integration

- **Calls the Course service** (`GET /courses/:id` → `price`) when `COURSE_SERVICE_URL` is set. Until then it uses `TEST_COURSE_PRICE`. The route is an assumption to confirm with the Course service owner.
- **Pushes webhooks to the Enrollment service** (`ENROLLMENT_WEBHOOK_URL`).

## Notes for the API gateway

The gateway should:
- **Forward** `/payments` and `/payments/*` to `http://localhost:3006`, with the paths unchanged and the `Authorization` header passed through. This service checks the token itself.
- **Keep `ENROLLMENT_WEBHOOK_URL` pointing directly at the Enrollment service** (port 3005), not at the gateway. A gateway that re-formats the JSON body would break the webhook signature.

## Run

```
npm install
npm run start:dev
```

`.env` keys:
- `PORT`, `MONGO_URI`, `JWT_SECRET`: shared with the team
- `WEBHOOK_SECRET`: must equal enrollment-service's
- `ENROLLMENT_WEBHOOK_URL`, `TEST_COURSE_PRICE`, `CURRENCY`
- optional: `COURSE_SERVICE_URL`

## Tests

`npm run test:e2e` runs 9 tests against a fake Enrollment receiver, using the test database `payment_test_db`:
- `401` without a token
- the price comes from the course, and the pending payment is reused
- the webhook is sent with a correct HMAC signature
- a declined payment sends `payment.failed`
- paying twice gets `409`
- retry after a 500
- resend keeps the same `eventId`
- another student's payment gets `403`
- invalid input gets `400`
