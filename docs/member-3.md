# My part: Enrollment service and Payment service

## 1. Overview

I built two NestJS microservices. Each one has its own MongoDB database.

| Service | Port (local) | Database | What it does |
|---|---|---|---|
| **Enrollment** | 3005 | `enrollment_db` | Knows which student is enrolled in which course. The other services ask it before they open lessons, quizzes or chat. |
| **Payment** | 3006 | `payment_db` | Creates the order, takes the payment and tells Enrollment when the payment is finished. |

**How they work together:** the student pays, then Payment sends a message (a webhook) to Enrollment, and Enrollment adds the student to the course.

The payment is simulated. There is no real bank and no real money. The student clicks Approve or Decline on a test screen.

## 2. Architecture diagram

![Architecture diagram](images/member-3-architecture.png)

**How the services communicate:** they use HTTP requests (REST) with JSON. The thick arrow is the webhook: Payment sends it by itself when a payment finishes, and Enrollment does not have to ask.

- The website never calls my services directly. It goes through the API Gateway.
- The webhook goes straight from Payment to Enrollment. It does not go through the gateway.
- No service opens the database of another service.

## 3. API endpoints

"Login" means the request needs the header `Authorization: Bearer <token>`.
The IDs are shortened and some fields are left out to keep the examples short.

### Enrollment service

| Method | Path | Purpose | Who can call it |
|---|---|---|---|
| GET | `/enrollments/check` | Is this student enrolled in this course? | Other services only (blocked in the gateway) |
| POST | `/enrollments` | Enroll in a free course | Student login |
| GET | `/enrollments/me` | My courses, with the course name and price | Login |
| GET | `/enrollments/stats` | Number of students in each course | Everyone |
| GET | `/enrollments/:id` | One enrollment | Login (the owner or an instructor) |
| DELETE | `/enrollments/:id` | Leave a course | Login (the owner) |
| GET | `/courses/:courseId/enrollments` | Students of one course | Instructor login |
| POST | `/enrollments/webhooks/payment` | Receives the webhook from Payment | Payment service only (signature) |

**Examples**

`GET /enrollments/check?userId=6b29a7...&courseId=6b28e0...`
```json
{ "enrolled": true }
```

`POST /enrollments`
```json
{ "courseId": "6b28e0..." }
```
Response for a free course (201):
```json
{ "_id": "6b29a7...", "userId": "6b29a7...", "courseId": "6b28e0...", "status": "active", "source": "free" }
```
Response for a paid course (400):
```json
{
  "message": "This course costs 300. Pay for it first through the Payment service (POST /payments/checkout).",
  "error": "Bad Request",
  "statusCode": 400
}
```

`GET /enrollments/me`
```json
[
  {
    "_id": "6b29a7...",
    "courseId": "6b28e0...",
    "status": "active",
    "source": "paid",
    "paymentId": "6b29a7...",
    "course": { "title": "Databases with MongoDB", "category": "Data", "price": 300, "color": "teal" }
  }
]
```

`GET /enrollments/stats?courseId=6b28e0...`
```json
{ "courseId": "6b28e0...", "students": 3 }
```
Without `courseId` it returns a list with all the courses.

`GET /enrollments/6b29a7...`
```json
{ "_id": "6b29a7...", "userId": "6b29a7...", "courseId": "6b28e0...", "status": "active", "source": "paid" }
```

`DELETE /enrollments/6b29a7...` (the record stays, only the status changes)
```json
{ "_id": "6b29a7...", "courseId": "6b28e0...", "status": "cancelled", "source": "paid" }
```

`GET /courses/6b28e0.../enrollments`
```json
[{ "_id": "6b29a7...", "userId": "6b29a7...", "courseId": "6b28e0...", "status": "active", "source": "paid" }]
```

`POST /enrollments/webhooks/payment`
```json
{
  "eventId": "15b4ff83-044a-4398-a58b-ef7991399435",
  "type": "payment.succeeded",
  "paymentId": "6b29a7...",
  "userId": "6b29a7...",
  "courseId": "6b28e0...",
  "amount": 300
}
```
Response:
```json
{ "received": true, "duplicate": false, "enrolled": true, "enrollmentId": "6b29a7..." }
```

### Payment service

All the routes need a login. A student can only see their own payments.

| Method | Path | Purpose |
|---|---|---|
| POST | `/payments/checkout` | Create an order for a course |
| POST | `/payments/:id/simulate` | Approve or decline the payment |
| GET | `/payments/me` | My payments |
| GET | `/payments/:id` | One payment (the receipt) |
| POST | `/payments/:id/resend-webhook` | Send the same webhook again |

**Examples**

`POST /payments/checkout`
```json
{ "courseId": "6b28e0..." }
```
Response (201). The price comes from the Course service, not from the browser:
```json
{ "_id": "6b29a7...", "courseId": "6b28e0...", "amount": 300, "currency": "EGP", "status": "pending", "webhookDelivered": false }
```

`POST /payments/6b29a7.../simulate`
```json
{ "result": "success" }
```
Response (`result` can be `success` or `fail`):
```json
{
  "payment": { "_id": "6b29a7...", "amount": 300, "status": "succeeded", "webhookDelivered": true, "webhookAttempts": 1 },
  "webhook": { "delivered": true, "attempts": 1, "response": { "received": true, "duplicate": false, "enrolled": true } }
}
```

`GET /payments/me`
```json
[{ "_id": "6b29a7...", "courseId": "6b28e0...", "amount": 300, "currency": "EGP", "status": "succeeded" }]
```

`GET /payments/6b29a7...`
```json
{ "_id": "6b29a7...", "amount": 300, "currency": "EGP", "status": "succeeded", "webhookDelivered": true, "webhookAttempts": 1 }
```

`POST /payments/6b29a7.../resend-webhook` (Enrollment sees that it is a repeat and ignores it)
```json
{
  "payment": { "_id": "6b29a7...", "status": "succeeded", "webhookAttempts": 2 },
  "webhook": { "delivered": true, "attempts": 1, "response": { "received": true, "duplicate": true } }
}
```

## 4. Database schemas

MongoDB also adds `_id` to every record. Mongoose adds `createdAt` and `updatedAt`.

### `enrollment_db`

It has two collections:

![The two collections in enrollment_db](images/member-3-enrollment-db.png)

**Collection `enrollments`**

| Field | Type | Meaning |
|---|---|---|
| userId | String | The student |
| courseId | String | The course |
| status | String | `active` or `cancelled` |
| source | String | `free` or `paid` |
| paymentId | String (optional) | The payment, if the course was paid |

A student can have only one enrollment for each course (unique index on `userId` + `courseId`).

Example: a student who paid, so `source` is `paid` and `status` is `active`.

![A record in the enrollments collection](images/member-3-enrollments.png)

**Collection `processedevents`** (webhooks that were already handled)

| Field | Type | Meaning |
|---|---|---|
| eventId | String (unique) | The ID of the webhook |
| type | String | `payment.succeeded` or `payment.failed` |
| paymentId | String | The payment |

Example: one webhook for a payment that succeeded and one for a payment that failed.

![Records in the processedevents collection](images/member-3-processedevents.png)

### `payment_db`

**Collection `payments`**

| Field | Type | Meaning |
|---|---|---|
| userId | String | The student |
| courseId | String | The course |
| amount | Number | The price |
| currency | String | For example `EGP` |
| status | String | `pending`, `succeeded` or `failed` |
| completedAt | Date (optional) | When the payment finished |
| webhookEventId | String (optional) | The ID of the webhook |
| webhookDelivered | Boolean | Did Enrollment receive it? |
| webhookAttempts | Number | How many times it was sent |
| webhookDeliveredAt | Date (optional) | When it was received |
| webhookLastError | String (optional) | The last error, if it failed |

Example 1: a finished payment. The webhook was delivered, so `webhookDelivered` is `true`.

![A succeeded payment in the payments collection](images/member-3-payments-succeeded.png)

Example 2: an order that is not paid yet. No webhook was sent, so `webhookDelivered` is `false` and there is no `completedAt`.

![A pending payment in the payments collection](images/member-3-payments-pending.png)

## 5. Real-time feature: webhooks

**What it is:** a webhook is a message that one server sends to another server when something happens. When a payment finishes, Payment sends `POST /enrollments/webhooks/payment` to Enrollment.

**Why I chose it**
- A payment happens once, so there is no need to ask "is it paid yet?" again and again (polling).
- The message goes from server to server, so it works even if the student closes the browser.
- Real payment companies also use webhooks.
- No one else in my team uses it.

**Event flow**

```mermaid
sequenceDiagram
    actor S as Student
    participant P as Payment service
    participant E as Enrollment service
    participant N as Notification service

    S->>P: Click Approve
    P->>P: Save payment as succeeded
    P->>E: Webhook (signed message)
    E->>E: Check signature
    E->>E: Check if it is a repeat
    E->>E: Enroll the student
    E->>N: Send notification
    E-->>P: 200 received
    P-->>S: Payment done
```

**How I made it safe**

| Problem | Solution |
|---|---|
| Someone sends a fake "paid" message | Payment signs each message with a secret (HMAC SHA-256). A wrong signature gets 401. |
| Someone sends an old message again | A message older than 5 minutes gets 401. |
| Enrollment is down or slow | Payment tries up to 3 times. |
| The same message arrives twice | Every message has an `eventId`. Enrollment saves it and ignores repeats. |

**How to test it**

**Test 1: from the website**
1. Sign in as a student and open a course that you do not have.
2. Click **Enroll now**, continue to the payment and click **Approve**.
3. The page shows that the enrollment is active, without a refresh.
4. Open the receipt. It shows if the webhook was delivered and the number of attempts.
5. Open **My enrollments**. The course is there.
6. Try again with another course and click **Decline**. The student is not enrolled.

**Test 2: send a fake webhook**

This request has a wrong signature. Run it in PowerShell:
```
Invoke-RestMethod -Method Post -Uri "https://lp-team-enrollment.vercel.app/enrollments/webhooks/payment" -ContentType "application/json" -Headers @{ "x-webhook-timestamp" = "$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"; "x-webhook-signature" = "sha256=fake" } -Body '{"eventId":"fake-1"}'
```
Result: error **401 Unauthorized**. Nobody is enrolled.

**Test 3: automatic tests**

In `backend/enrollment-service`, and then in `backend/payment-service`:
```
npm run test:e2e -- --verbose
```

| What is tested | Expected result |
|---|---|
| Correct webhook | The student is enrolled |
| Same webhook sent twice | It is handled only once |
| Wrong signature or no signature | 401 |
| Old webhook | 401 |
| `payment.failed` webhook | The student is not enrolled |
| Enrollment gives a server error | Payment tries again |

## 6. Next.js pages

| Page | Method | Why |
|---|---|---|
| `/checkout/[courseId]` | **CSR** | The page opens first, then the browser creates the order and shows the price. Checkout is a process (order, pay, confirm), and the browser asks the services at each step. It is private, so it does not need SEO. |
| `/my-enrollments` | **SSR** | It is private and different for each student. It must be up to date right after paying. |
| `/payments/[id]` (receipt) | **SSR** | It is private and must show the current payment status. |
| `/payment-help` | **SSG** | It is only text and it is the same for everyone. It is built once, so it opens very fast. |
| `/popular-courses` | **ISR** | It is the same for everyone, but the numbers change. It is rebuilt at most every 60 seconds. |

The pages are in `frontend/learning-platform/app/`.

## 7. NestJS components

### Enrollment service (`backend/enrollment-service/src`)

| Component | File | What it does |
|---|---|---|
| Controller | `enrollments/enrollments.controller.ts` | Main routes |
| Controller | `enrollments/course-enrollments.controller.ts` | Students of a course (instructor) |
| Controller | `enrollments/webhooks.controller.ts` | Receives the webhook |
| Service | `enrollments/enrollments.service.ts` | Enroll, check, count, handle the webhook |
| Service | `enrollments/course.client.ts` | Calls the Course service |
| Service | `enrollments/notification.client.ts` | Calls the Notification service |
| Module | `app.module.ts`, `enrollments/enrollments.module.ts` | Connect the parts together |
| Pipe | `common/parse-object-id.pipe.ts` | Checks that an ID is valid (400 if not) |
| Pipe | `main.ts` (`ValidationPipe`) | Checks the request data with the DTOs |
| Interceptor | `common/logging.interceptor.ts` | Logs each request and how long it took |
| DTO | `enrollments/create-enrollment.dto.ts` | Data for enrolling |
| DTO | `enrollments/check-enrollment.dto.ts` | Data for the check route |
| DTO | `enrollments/enrollment-stats.dto.ts` | Data for the numbers route |
| DTO | `enrollments/payment-webhook.dto.ts` | Data of the webhook |
| Guard | `common/jwt-auth.guard.ts` | Checks the login token |
| Guard | `common/roles.guard.ts` | Checks the role (student or instructor) |
| Guard | `common/webhook-signature.guard.ts` | Checks the webhook signature |

### Payment service (`backend/payment-service/src`)

| Component | File | What it does |
|---|---|---|
| Controller | `payments/payments.controller.ts` | All payment routes |
| Service | `payments/payments.service.ts` | Creates and finishes payments |
| Service | `payments/webhook.sender.ts` | Signs and sends the webhook |
| Service | `payments/course.client.ts` | Gets the price from the Course service |
| Module | `app.module.ts`, `payments/payments.module.ts` | Connect the parts together |
| Pipe | `common/parse-object-id.pipe.ts` | Checks that an ID is valid (400 if not) |
| Pipe | `main.ts` (`ValidationPipe`) | Checks the request data with the DTOs |
| Interceptor | `common/logging.interceptor.ts` | Logs each request and how long it took |
| DTO | `payments/create-checkout.dto.ts` | Data for a new order |
| DTO | `payments/simulate-payment.dto.ts` | `success` or `fail` |
| Guard | `common/jwt-auth.guard.ts` | Checks the login token |
| Guard | `common/roles.guard.ts` | Only students can pay |

## 8. Integration with teammates' services

**My services call:**

| From | To | Request | Why | If the other service is down |
|---|---|---|---|---|
| Payment | Course | `GET /courses/:id` | Get the real price | The order is not created (503) |
| Enrollment | Course | `GET /courses/:id` | Get the course name, category and price | My enrollments still opens, but without the course details from Enrollment |
| Enrollment | Notification | `POST /notifications` | Tell the student "You are enrolled in ..." | The student is still enrolled. The error is only logged |

Enrollment sends a secret key (`x-internal-key`) to Notification, so Notification knows that the request comes from a trusted service.

**My teammates' services call Enrollment:**

| Service | Request | Why |
|---|---|---|
| Lesson, Quiz, Assignment, Chat, Live session, Review | `GET /enrollments/check` | Only enrolled students can use the course content or write a review |
| Course | `GET /enrollments/stats` | Show the number of students on the course page |

**Where to see it:** the names and prices in **My enrollments** come from the Course service. The bell shows the message from Enrollment. The **Meeting access** box on a live session page shows if the student is enrolled.

## 9. Deployment

Platform: **Vercel**. Each service is a separate Vercel project. The databases are on MongoDB Atlas.

| Part | URL | Environment variables (names only) |
|---|---|---|
| Enrollment | https://lp-team-enrollment.vercel.app | `MONGO_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `INTERNAL_KEY`, `COURSE_SERVICE_URL`, `NOTIFICATION_URL`, `TEST_COURSE_PRICE` |
| Payment | https://lp-team-payment.vercel.app | `MONGO_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `ENROLLMENT_WEBHOOK_URL`, `COURSE_SERVICE_URL`, `CURRENCY`, `TEST_COURSE_PRICE` |
| API Gateway | https://lp-team-gateway.vercel.app | The address of each service, for example `ENROLLMENT_URL` and `PAYMENT_URL` |
| Website | https://lp-team-web.vercel.app | `API_URL`, `NEXT_PUBLIC_API_URL` |

`PORT` is used only on the local computer. `TEST_COURSE_PRICE` is used only if `COURSE_SERVICE_URL` is missing.

The main address of a service shows 404 because it has no home page. That is normal. To check that the services work, open:
- Enrollment: https://lp-team-enrollment.vercel.app/enrollments/stats (shows the number of students in each course)
- Payment: https://lp-team-payment.vercel.app/payments/me (shows 401, because it needs a login)
- Gateway: https://lp-team-gateway.vercel.app/api/courses (shows the courses)

## 10. Run and test locally

**You need:** Node.js 22.12 or newer, and a MongoDB database.

**Run only my two services**
1. In `backend/enrollment-service` and `backend/payment-service`, copy `.env.example` to `.env` and fill in the values. `WEBHOOK_SECRET` must be the same in both.
2. Open one terminal for each service:
```
cd backend/enrollment-service
npm install
npm run start:dev
```
```
cd backend/payment-service
npm install
npm run start:dev
```

**Run the whole platform (Windows)**

Every service needs its `.env` file first. Then, from the main project folder:
```
powershell -ExecutionPolicy Bypass -File .\local-test\start-all.ps1
```
Open http://localhost:3100. To stop everything:
```
powershell -ExecutionPolicy Bypass -File .\local-test\stop-all.ps1
```

**Run the automatic tests** (in each of the two service folders)
```
npm run test:e2e
```
Result: Enrollment 12 of 12 passed, Payment 9 of 9 passed.

**Screenshots**

1. Popular courses page

   ![Popular courses page](images/member-3-popular-courses.png)

2. Checkout page with the price

   ![Checkout page with the price](images/member-3-checkout.png)

3. Payment approved and enrollment active

   ![Payment approved and enrollment active](images/member-3-payment-approved.png)

4. Receipt with the webhook details

   ![Receipt](images/member-3-receipt.png)

   ![Webhook details on the receipt](images/member-3-receipt-webhook.png)

5. My enrollments with the new course

   ![My enrollments](images/member-3-my-enrollments.png)

6. The notification from Enrollment (opened from the bell)

   ![Notifications page](images/member-3-notifications.png)

7. Payment help page

   ![Payment help page](images/member-3-payment-help.png)

8. Test results in the terminal

   ![Enrollment tests: 12 passed](images/member-3-tests-enrollment.png)

   ![Payment tests: 9 passed](images/member-3-tests-payment.png)
