# Learning Platform: the shared Next.js frontend

One Next.js app for the whole team. It replaces the six separate frontends. One sign-in, one menu, one deployment.
Everything talks to the API Gateway (`NEXT_PUBLIC_API_URL`, default `http://localhost:8080/api`).

## Run it

```bash
npm install
cp .env.example .env.local     # the defaults already point at the gateway on port 8080
npm run dev                    # http://localhost:3100
```

Start the API Gateway and the services you want to try first. Pages whose service is down show a message instead of crashing.

Production check (this is where SSG and ISR really show):

```bash
npm run build && npm run start
```

## Who owns which pages

Each member edits only their own routes and components. Every page shows a badge with its rendering method.

| Member | Routes | Rendering |
|---|---|---|
| 1 Catalog and reviews | `/` | ISR (60 s) + CSR filter |
| | `/courses/[id]` | SSR + CSR short polling (reviews and stats, every 5 s) |
| | `/how-courses-work` | SSG |
| | `/sign-in` (shared by everyone) | CSR |
| 2 Lessons and Q&A | `/lessons`, `/lessons/[id]` | SSR, Q&A board is CSR (long polling) |
| | `/lesson-guide` | SSG |
| 3 Enrollment and payment | `/popular-courses` | ISR (60 s) |
| | `/checkout/[courseId]` | CSR (webhook result shown by polling) |
| | `/payments/[id]`, `/my-enrollments` | SSR |
| | `/payment-help` | SSG |
| 4 Quizzes and assignments | `/quizzes` | ISR (60 s) |
| | `/quizzes/[id]` | CSR (SSE leaderboard) |
| | `/assignments` | CSR |
| | `/assignments/[id]` | SSR |
| | `/quiz-guide` | SSG |
| 5 Live sessions and chat | `/session-schedule` | ISR (60 s) |
| | `/chat-room` | CSR (WebSockets) |
| | `/sessions/[id]` | SSR |
| | `/chat-guidelines` | SSG |
| 6 Progress and notifications | `/top-learners` | ISR (60 s) |
| | `/my-progress` | SSR |
| | `/notifications` | CSR (SSE) |
| | `/how-progress-works` | SSG |

## Folder layout

```
app/                    one folder per route (see the table)
app/(quiz)/             Member 4's pages; quiz.css is scoped to .quiz-app so it cannot affect other pages
components/             shared: Header, CourseArt, CategoryTag, RenderBadge, NotificationsProvider ...
components/lesson/      Member 2     components/quiz/   Member 4
lib/config.ts           the ONE place with every backend address
lib/client-auth.ts, server-auth.ts, token.ts    the single login (cookie lp_token)
lib/api.ts              server-side data helpers (courses, reviews, lessons, enrollment)
lib/quiz/               Member 4's API helpers
```

## The single login

`/sign-in` calls the Authentication Service and stores the token in the cookie `lp_token`.
Every page reads that one cookie: server pages with `getServerToken()`, browser code with `getToken()`.
Do not add another login page or another place to keep the token.

## What changed from the separate apps (teammates read this)

- Course names and ids now come from the Course service (`/courses`). The temporary `c1`..`c6` lists are gone.
- Chat, quiz, lessons, enrollment and progress no longer use their own login (pasted token, `sessionStorage`, `localStorage`). They use the shared cookie.
- Backend addresses are no longer read from each page. They live in `lib/config.ts` and default to the API Gateway.
- Next.js 14 code (quiz) was moved to Next.js 16: `params` is a Promise (`const { id } = await params`).
- Old home pages that only redirected were removed. `/` is now the course catalog.
- Member 4's old home page (it held the old login card) became `/quiz-guide`.

## Deploy

Deploy this folder as one Vercel project. Set `API_URL` and `NEXT_PUBLIC_API_URL` to the deployed gateway
(for example `https://your-gateway.onrender.com/api`). The gateway must allow your Vercel address in CORS.
WebSockets (chat) and Server-Sent Events (notifications, quiz leaderboard) are not run by Vercel. They go to the gateway or the services,
which must run on a host that keeps connections open.

## Not tested yet against the real services

The build, the types and all routes were checked against a stand-in gateway. Check these with the real services running:
chat over WebSocket through the gateway, the notification bell (SSE through the gateway), the live quiz leaderboard, and the look of the quiz pages.
If SSE or WebSocket misbehave through the gateway, set `NEXT_PUBLIC_NOTIFICATION_URL` or `NEXT_PUBLIC_CHAT_URL` to the service address (see `.env.example`).
