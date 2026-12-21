// Creates demo accounts and content through the API gateway, the same way the website would.
// Run after start-all.ps1:   node local-test/seed-demo.mjs
// Safe to run twice: it reuses the accounts and skips content that already exists.

const API = process.env.API_URL ?? 'http://localhost:8080/api';


// Test accounts for local testing only (not real people, not real passwords)
const INSTRUCTOR = { name: 'Demo Instructor', email: 'demo.instructor@example.com', password: 'DemoPass123', role: 'instructor' };
const STUDENT = { name: 'Demo Student', email: 'demo.student@example.com', password: 'DemoPass123', role: 'student' };
const STUDENT2 = { name: 'Other Student', email: 'other.student@example.com', password: 'DemoPass123', role: 'student' };

async function api(method, path, token, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function account(user) {
  const reg = await api('POST', '/auth/register', null, user);
  if (reg.status !== 201 && reg.status !== 409) throw new Error(`register ${user.email}: ${reg.status} ${JSON.stringify(reg.data)}`);
  const login = await api('POST', '/auth/login', null, { email: user.email, password: user.password });
  if (login.status >= 300) throw new Error(`login ${user.email}: ${login.status} ${JSON.stringify(login.data)}`);
  console.log(`account ready: ${user.email} (${user.role})`);
  return login.data.accessToken;
}

async function must(label, p) {
  const r = await p;
  if (r.status >= 300) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data)}`);
  console.log(`created ${label}`);
  return r.data;
}

const teacher = await account(INSTRUCTOR);
await account(STUDENT);
await account(STUDENT2);

const existing = await api('GET', '/courses');
if (Array.isArray(existing.data) && existing.data.some((c) => c.title === 'Web Development with Next.js')) {
  const sessions = await api('GET', '/sessions');
  if (Array.isArray(sessions.data) && sessions.data.length === 0) {
    const webId = existing.data.find((c) => c.title === 'Web Development with Next.js')._id;
    await must('live session "Q&A with the instructor" (tomorrow)', api('POST', '/sessions', teacher, {
      courseId: webId, title: 'Q&A with the instructor',
      startsAt: new Date(Date.now() + 864e5).toISOString(), meetingUrl: 'https://meet.example.com/demo-session',
    }));
  }
  console.log('\nDemo courses already exist, nothing else to create.');
  process.exit(0);
}

const web = await must('course "Web Development with Next.js" (EGP 450)', api('POST', '/courses', teacher, {
  title: 'Web Development with Next.js', description: 'Build modern web apps with React and Next.js.',
  price: 450, category: 'Programming', lessons: 3,
}));
const data = await must('course "Databases with MongoDB" (EGP 300)', api('POST', '/courses', teacher, {
  title: 'Databases with MongoDB', description: 'Model, query and index data with MongoDB.',
  price: 300, category: 'Data', lessons: 2,
}));

const lessons = [
  [web._id, 1, 'Pages and routing'], [web._id, 2, 'Rendering methods'], [web._id, 3, 'Fetching data'],
  [data._id, 1, 'Documents and collections'], [data._id, 2, 'Indexes'],
];
for (const [courseId, order, title] of lessons) {
  await must(`lesson "${title}"`, api('POST', '/lessons', teacher, {
    courseId, order, title, content: `Lesson content for "${title}".`,
  }));
}

await must('quiz "Next.js basics"', api('POST', '/quizzes', teacher, {
  courseId: web._id, title: 'Next.js basics', durationMinutes: 10,
  questions: [
    { text: 'Which method builds a page on every request?', options: ['SSG', 'SSR', 'ISR'], correctIndex: 1 },
    { text: 'Which method rebuilds a static page every N seconds?', options: ['ISR', 'CSR', 'SSR'], correctIndex: 0 },
  ],
}));
await must('assignment "Build a landing page"', api('POST', '/assignments', teacher, {
  courseId: web._id, title: 'Build a landing page', description: 'Use at least two rendering methods.',
  dueDate: new Date(Date.now() + 7 * 864e5).toISOString(), maxScore: 100,
}));
await must('live session "Q&A with the instructor" (in 1 hour)', api('POST', '/sessions', teacher, {
  courseId: web._id, title: 'Q&A with the instructor',
  startsAt: new Date(Date.now() + 3600e3).toISOString(), meetingUrl: 'https://meet.example.com/demo-session',
}));

console.log(`
Done. Sign in on http://localhost:3100/sign-in with one of the demo accounts above
(the password is in this file, at the top).`);
