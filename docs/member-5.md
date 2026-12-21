# Member 5: live-session, chat

## 1. Overview
TODO: purpose of each service.

## 2. Architecture
```mermaid
flowchart LR
  FE[Next.js] --> GW[API Gateway]
  GW --> live_session[live-session]
  live_session --> live_session_db[(live_session_db)]
  live_session --> enrollment[enrollment]
  GW --> chat[chat]
  chat --> chat_db[(chat_db)]
  chat --> enrollment[enrollment]
```

## 3. API endpoints
### live-session
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| POST | /sessions | TODO | TODO |
| GET | /sessions | TODO | TODO |
| GET | /sessions/:id | TODO | TODO |
| PATCH | /sessions/:id | TODO | TODO |
| DELETE | /sessions/:id | TODO | TODO |
### chat
| Method | Path | Purpose | Request / response |
|---|---|---|---|
| GET | /messages | TODO | TODO |

## 4. Database schemas
`backend/live-session-service/src/sessions/session.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SessionDocument = HydratedDocument<Session>;

@Schema({ timestamps: true })
export class Session {
  @Prop({ required: true }) courseId: string;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) startsAt: Date;
  @Prop({ required: true }) meetingUrl: string;
  @Prop({ required: true }) instructorId: string;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
```
`backend/chat-service/src/chat/message.schema.ts`
```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MessageDocument = HydratedDocument<Message>;

@Schema({ timestamps: true })
export class Message {
  @Prop({ required: true, index: true }) courseId: string;
  @Prop({ required: true }) userId: string;
  @Prop({ required: true }) text: string;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
```

## 5. Real-time feature
Method: WebSockets. TODO: why chosen, event flow, how to test.

## 6. Pages and rendering
/session-schedule (ISR), /chat-room (CSR), /sessions/[id] (SSR), /chat-guidelines (SSG)
TODO: reason for each.

## 7. NestJS components
- `backend/live-session-service/src/app.module.ts`
- `backend/live-session-service/src/common/jwt-auth.guard.ts`
- `backend/live-session-service/src/common/logging.interceptor.ts`
- `backend/live-session-service/src/common/optional-jwt.guard.ts`
- `backend/live-session-service/src/common/parse-object-id.pipe.ts`
- `backend/live-session-service/src/common/roles.guard.ts`
- `backend/live-session-service/src/sessions/create-session.dto.ts`
- `backend/live-session-service/src/sessions/sessions.controller.ts`
- `backend/live-session-service/src/sessions/sessions.module.ts`
- `backend/live-session-service/src/sessions/sessions.service.ts`
- `backend/live-session-service/src/sessions/update-session.dto.ts`
- `backend/chat-service/src/app.module.ts`
- `backend/chat-service/src/chat/chat-access.service.ts`
- `backend/chat-service/src/chat/chat.module.ts`
- `backend/chat-service/src/chat/get-messages.dto.ts`
- `backend/chat-service/src/chat/join-room.dto.ts`
- `backend/chat-service/src/chat/messages.controller.ts`
- `backend/chat-service/src/chat/messages.service.ts`
- `backend/chat-service/src/chat/send-message.dto.ts`
- `backend/chat-service/src/common/jwt-auth.guard.ts`
- `backend/chat-service/src/common/logging.interceptor.ts`

## 8. Integration with teammates
TODO: which calls, when, and what happens if the other service is down.

## 9. Deployment
| Service | Platform | URL | Environment variables |
|---|---|---|---|
| live-session | TODO | TODO | ENROLLMENT_SERVICE_URL, JWT_SECRET, MONGO_URI, PORT |
| chat | TODO | TODO | ENROLLMENT_SERVICE_URL, JWT_SECRET, MONGO_URI, PORT |
| frontend | TODO | TODO | API_URL, ASSIGNMENT_URL, ENROLLMENT_URL, LESSON_URL, LIVE_SESSION_URL, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CHAT_URL, NEXT_PUBLIC_ENROLLMENT_URL, NEXT_PUBLIC_NOTIFICATION_URL, NEXT_PUBLIC_PAYMENT_URL, NEXT_PUBLIC_PROGRESS_URL, NEXT_PUBLIC_QA_URL, NOTIFICATION_URL, PAYMENT_URL, PROGRESS_URL, QUIZ_URL |

## 10. Run, test and screenshots
    cd backend/live-session-service && npm install && npm run start:dev
    cd backend/chat-service && npm install && npm run start:dev

TODO: test steps and screenshots.
