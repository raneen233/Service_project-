# review-service

Course ratings and comments.

## Run

Needs Node.js 22.12+ and MongoDB.

```bash
npm ci
cp .env.example .env   # then set JWT_SECRET (same value as the auth service)
npm run start:dev      # http://localhost:3002
```

## Auth

Every request needs `Authorization: Bearer <token>`. The token payload must contain `userId` and `role`.

## Endpoints

| Method | Path | Who | Description |
|---|---|---|---|
| POST | /reviews | student | Add a review: `{ courseId, rating, comment? }` |
| GET | /reviews?courseId= | any user | Reviews of a course |
| GET | /reviews/summary?courseId= | any user | Average rating and count |
| PATCH | /reviews/:id | owner | Edit a review |
| DELETE | /reviews/:id | owner | Delete a review |
