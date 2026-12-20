# Frontend (Next.js 14)

See the README in the parent folder for how to run everything.
Run only this part: `npm install && npm run dev` (http://localhost:3107), with both services already running.
The browser calls `/api/quiz/...` and `/api/assignment/...`; `next.config.js` forwards them to the services
(`QUIZ_URL` and `ASSIGNMENT_URL`, defaults http://localhost:3007 and http://localhost:3008).
Design tokens (colours, fonts) are the CSS variables at the top of `src/app/globals.css`.
