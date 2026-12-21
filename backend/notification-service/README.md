# Notification Service (Member 6)

Stores notifications and **pushes them to the browser in real time with Server-Sent Events (SSE)**.
Port **3012**, database **`notification_db`**.

## Real-time feature: SSE

| | |
|---|---|
| Endpoint | `GET /notifications/stream?token=<JWT>` (`text/event-stream`) |
| Why SSE | Notifications flow in one direction (server → browser). SSE is plain HTTP, the browser reconnects by itself (`EventSource`), and it is simpler than WebSockets. |
| Events | `ready` (unread count), `notification` (a new one), `unread` (count changed), `ping` (heartbeat every 25 s) |
| Reconnect | Every event carries an `id`. After a drop the browser sends `Last-Event-ID`; the server replays the missed notifications (max 50). |
| Auth | `EventSource` cannot set headers, so **only this route** also accepts the JWT as `?token=` (`@AllowQueryToken()`). Other routes still need `Authorization: Bearer`. |

Flow: another service `POST /notifications` (with `x-internal-key`) → `NotificationsService.send()` saves it →
`NotificationStreamService.publish()` → every open stream of that user receives the `notification` event.

Test it:
```bash
node scripts/make-token.mjs student my-user-id          # prints a JWT
curl -N "http://localhost:3012/notifications/stream?token=<JWT>"
# in another terminal:
curl -X POST localhost:3012/notifications -H "x-internal-key: <INTERNAL_KEY>" -H "content-type: application/json" \
  -d '{"userIds":["my-user-id"],"title":"Hello","message":"It works","type":"general"}'
```
The first terminal prints the event immediately.

> The event bus is in memory, so run **one instance** of this service (fine for the project). Several instances would need Redis pub/sub.

## API
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/notifications` | instructor, admin, service | Create for `userIds[]` → `{ "sent": 2 }` |
| GET | `/notifications/stream` | student, instructor, admin | SSE stream |
| GET | `/notifications/me?unread=true&page=1` | any user | `{ page, unreadCount, items[] }` |
| PATCH | `/notifications/me/read-all` | any user | `{ "updated": 3 }` |
| PATCH | `/notifications/:id/read` | any user | Marks one read |
| DELETE | `/notifications/:id` | any user | 204 |
| GET | `/health` | public | `{ service, status }` |

## Data: collection `notifications`
`userId` (indexed), `title` (≤150), `message` (≤1000), `type` (`general|course|quiz|assignment|payment|live|progress`), `read` (default false), `createdAt`, `updatedAt`.

## NestJS building blocks
| Block | File |
|---|---|
| Module | `src/app.module.ts`, `src/notifications/notifications.module.ts` |
| Controller | `src/notifications/notifications.controller.ts` |
| Service | `src/notifications/notifications.service.ts`, `notification-stream.service.ts` |
| DTO | `src/notifications/dto/notification.dto.ts` |
| Pipes | global `ValidationPipe` (`src/main.ts`), `src/common/parse-object-id.pipe.ts` |
| Interceptor | `src/common/logging.interceptor.ts` |
| Guard | `src/common/auth.ts` (`JwtAuthGuard`, roles, `x-internal-key`, `@AllowQueryToken`) |

## Env vars
`PORT`, `MONGO_URI`, `JWT_SECRET`, `INTERNAL_KEY` (see `.env.example`). Run: `npm i && npm run start:dev`.
