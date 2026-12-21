# Progress Service (Member 6)

Tracks completed lessons and quiz/assignment scores per student and course, and builds the leaderboard.
Port **3011**, database **`progress_db`**.

## API
| Method | Path | Role | Purpose / example |
|---|---|---|---|
| PUT | `/progress/courses/:courseId/lessons` | instructor, admin, service | Set the lessons of a course. Body `{"lessonIds":["l1","l2"]}` |
| POST | `/progress/me/:courseId/lessons/:lessonId` | student | Mark complete → `{ completedCount, totalLessons, percentage, scores, averageScore }` |
| DELETE | `/progress/me/:courseId/lessons/:lessonId` | student | Undo |
| POST | `/progress/scores` | instructor, admin, service | Save a score. Body `{studentId, courseId, type:"quiz", refId, score:7, maxScore:8}` |
| POST | `/progress/me/sync` | student | **Integration**: pulls quiz + graded assignment scores from the teammates' services, saves them, notifies the student → `{ synced: 2, courses: [...] }` |
| GET | `/progress/me` | student | All my courses (array of the summary above) |
| GET | `/progress/me/:courseId` | student | One course |
| GET | `/progress/courses/:courseId` | instructor, admin, service | Every student of a course |
| GET | `/progress/leaderboard?limit=10` | **public** | `[{ rank, studentId, label, lessons, points }]`. Points = 10 per lesson + up to 50 per score |
| GET | `/health` | public | health |

## Data
- `courselessons`: `courseId` (unique), `lessonIds[]`
- `progresses`: `studentId`, `courseId` (unique together), `completedLessons[{lessonId, completedAt}]`, `scores[{type, refId, score, maxScore, date}]`, timestamps

## Integration
- **Notification service** (own): `src/progress/notification.client.ts` → `POST {NOTIFICATION_URL}/notifications` with `x-internal-key` when a course reaches 100 % or a score is synced. This is what makes the SSE bell light up.
- **Quiz service** (Member 4): `GET {QUIZ_SERVICE_URL}/quizzes/student/:id/attempts`
- **Assignment service**: `GET {ASSIGNMENT_SERVICE_URL}/assignments/student/:id/submissions` (graded only; the submission has no max score, so 100 is assumed)

All three calls live in `src/progress/teammate.clients.ts` / `notification.client.ts`, have a timeout, and never break progress saving if the other service is down.

## NestJS building blocks
Module `src/progress/progress.module.ts`, `src/app.module.ts` · Controller `progress.controller.ts` · Services `progress.service.ts` + the two clients · DTOs `dto/progress.dto.ts` · Pipes: global `ValidationPipe` (`main.ts`), `src/common/course-id.pipe.ts` · Interceptor `src/common/logging.interceptor.ts` · Guard `src/common/auth.ts`.

## Env vars
`PORT`, `MONGO_URI`, `JWT_SECRET`, `INTERNAL_KEY`, `NOTIFICATION_URL`, `QUIZ_SERVICE_URL`, `ASSIGNMENT_SERVICE_URL`. Run: `npm i && npm run start:dev`.
