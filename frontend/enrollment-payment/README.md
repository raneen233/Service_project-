# Frontend: Enrollment and Payment

A Next.js app for the **Enrollment** (port 3005) and **Payment** (port 3006) services. It follows the team design: the same colours, fonts and cards as `frontend/chat`.

It runs on **http://localhost:3100**.

## Pages and rendering methods

| Method | Page | How it is built | Why this method |
|---|---|---|---|
| **CSR** | `/checkout/[courseId]` | `"use client"`: built in the browser, which calls Payment (3006) and Enrollment (3005) directly | Interactive: payment method, form, Pay button, provider screen and a live status timeline |
| **SSR** | `/my-enrollments` | `dynamic = "force-dynamic"`: built on the server for every request, using the login cookie | Each student's own courses and payments, always current (for example right after paying) |
| **SSR** | `/payments/[id]` | Same as above | The receipt / "Confirmation" step, including the webhook delivery record |
| **SSG** | `/payment-help` | `dynamic = "force-static"`: built once by `npm run build` | The content never changes |
| **ISR** | `/popular-courses` | `revalidate = 60`: built once, then rebuilt on the server at most every 60 seconds | Enrollment numbers (`GET /enrollments/stats`) change slowly, so this avoids calling the service on every visit |
| CSR | `/sign-in` | Client page | Temporary test sign-in (see below) |

Each page shows a badge (for example **"ISR · rebuilt on the server every 60 seconds"**) so the rendering method is visible in the demo. The SSR and ISR badges also show the time the page was built.

## The checkout flow (real-time feature: webhooks)

1. **Opening `/checkout/c1`:** checks `GET /enrollments/me` (already enrolled?), then calls `POST /payments/checkout`, which creates a pending order with the price from the Payment service.
2. **Pay:** opens the simulated **test payment provider**, which has **Approve** and **Decline** buttons.
3. **The provider's answer:** the page calls `POST /payments/:id/simulate`. The Payment service finalizes the payment and **pushes the signed webhook** to the Enrollment service, which creates the enrollment.
4. **Confirmation:** the page confirms with `GET /enrollments/me` and shows **Enrollment activated**, with links to the receipt and "My enrollments".

## Sign-in (temporary)

The team has no login service yet. Create a test token in `enrollment-service`:
```
node scripts/make-token.mjs student
```
Paste it on `/sign-in`. It is stored in the `lp_token` cookie, so both the browser (CSR) and the server (SSR) can use it.

## Run

1. Start the two services (`npm run start:dev` in `enrollment-service` and in `payment-service`).
2. Then, in this folder:

```
npm install
npm run dev
```

Open http://localhost:3100.

For a production build (needed to see SSG and ISR behave as they would in production):

```
npm run build
npm start
```

Service addresses default to `http://localhost:3005` and `http://localhost:3006`. You can override them with `ENROLLMENT_URL` / `PAYMENT_URL` (server) and `NEXT_PUBLIC_ENROLLMENT_URL` / `NEXT_PUBLIC_PAYMENT_URL` (browser).

**Course names** are a temporary list (`lib/courses.ts`, taken from the design) until the Course service exists. **Prices** always come from the Payment service.

## Working with the API gateway

The frontend only calls routes the team gateway will expose: `/payments/*`, `/enrollments/me` and `/enrollments/stats`, always with the login token. It never calls the service-only `/enrollments/check` or the webhook route. When the gateway exists, point both URLs at it in `.env.local`:

```
NEXT_PUBLIC_ENROLLMENT_URL=http://localhost:<gateway-port>
NEXT_PUBLIC_PAYMENT_URL=http://localhost:<gateway-port>
ENROLLMENT_URL=http://localhost:<gateway-port>
PAYMENT_URL=http://localhost:<gateway-port>
```

Then run `npm run build` again, because `NEXT_PUBLIC_` values are fixed at build time.
