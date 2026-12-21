# course-service

Add, edit and list courses.

## Run

Needs Node.js 22.12+ and MongoDB.

```bash
npm ci
cp .env.example .env   # then set JWT_SECRET (same value as the auth service)
npm run start:dev      # http://localhost:3001
```

## Auth

Every request needs `Authorization: Bearer <token>`. The token payload must contain `userId` and `role`.

## Endpoints

| Method | Path | Who | Description |
|---|---|---|---|
| POST | /courses | instructor | Add a course: `{ title, description, price }` |
| GET | /courses | any user | List courses |
| GET | /courses/:id | any user | One course |
| PATCH | /courses/:id | owning instructor | Edit a course |
