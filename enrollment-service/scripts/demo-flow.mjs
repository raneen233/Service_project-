// Demo of the webhook real-time feature, step by step.
// Start both services first (enrollment-service on 3005, payment-service on 3006), then,
// from the enrollment-service folder:
//   node scripts/demo-flow.mjs
import { createHmac, randomBytes } from 'crypto';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const ENROLLMENT = process.env.ENROLLMENT_URL ?? 'http://localhost:3005';
const PAYMENT = process.env.PAYMENT_URL ?? 'http://localhost:3006';

const env = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '.env'), 'utf8');
const JWT_SECRET = env.match(/^JWT_SECRET=(.*)$/m)[1].trim();

function makeToken(userId, role) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId, role, iat: now, exp: now + 3600 })}`;
  return `${unsigned}.${createHmac('sha256', JWT_SECRET).update(unsigned).digest('base64url')}`;
}

async function call(method, url, { token, body, headers = {} } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

const step = (n, text) => console.log(`\n=== Step ${n}: ${text}`);
const show = (r) => console.log(`HTTP ${r.status}`, JSON.stringify(r.data, null, 2));

const studentId = randomBytes(12).toString('hex');
const courseId = 'demo-course-' + randomBytes(3).toString('hex');
const student = makeToken(studentId, 'student');
console.log(`Student ${studentId}, course ${courseId}`);

step(1, 'Is the student enrolled before paying? (what teammates\' services ask)');
show(await call('GET', `${ENROLLMENT}/enrollments/check?userId=${studentId}&courseId=${courseId}`));

step(2, 'Student clicks "Enroll": Payment service creates a pending payment');
const checkout = await call('POST', `${PAYMENT}/payments/checkout`, { token: student, body: { courseId } });
show(checkout);
const paymentId = checkout.data._id;

step(3, 'Student clicks "Pay" on the fake checkout page -> Payment service pushes the webhook');
show(await call('POST', `${PAYMENT}/payments/${paymentId}/simulate`, { token: student, body: { result: 'success' } }));

step(4, 'Enrolled now? (the webhook created the enrollment, no polling involved)');
show(await call('GET', `${ENROLLMENT}/enrollments/check?userId=${studentId}&courseId=${courseId}`));

step(5, 'Same event sent again -> Enrollment service detects the duplicate');
show(await call('POST', `${PAYMENT}/payments/${paymentId}/resend-webhook`, { token: student }));

step(6, 'Attacker sends a fake "payment succeeded" webhook without the secret -> rejected');
show(
  await call('POST', `${ENROLLMENT}/enrollments/webhooks/payment`, {
    body: {
      eventId: 'fake', type: 'payment.succeeded', paymentId: 'fake',
      userId: 'attacker', courseId, amount: 0,
    },
    headers: { 'x-webhook-timestamp': String(Math.floor(Date.now() / 1000)), 'x-webhook-signature': 'sha256=forged' },
  }),
);

step(7, 'A declined payment: webhook "payment.failed", no enrollment');
const course2 = courseId + '-b';
const checkout2 = await call('POST', `${PAYMENT}/payments/checkout`, { token: student, body: { courseId: course2 } });
show(await call('POST', `${PAYMENT}/payments/${checkout2.data._id}/simulate`, { token: student, body: { result: 'fail' } }));
show(await call('GET', `${ENROLLMENT}/enrollments/check?userId=${studentId}&courseId=${course2}`));

step(8, 'Student\'s "My courses" list');
show(await call('GET', `${ENROLLMENT}/enrollments/me`, { token: student }));
