import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Connection } from 'mongoose';
import { createHmac, randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { createServer, IncomingMessage, Server } from 'http';
import { AddressInfo } from 'net';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

// The tests use a separate database (enrollment_test_db) that is deleted at the end
const env = readFileSync(`${import.meta.dirname}/../.env`, 'utf8');
const read = (key: string) => env.match(new RegExp(`^${key}=(.*)$`, 'm'))![1].trim();
process.env.MONGO_URI = read('MONGO_URI').replace('/enrollment_db?', '/enrollment_test_db?');
process.env.TEST_COURSE_PRICE = '499';
// Tests must not depend on the Course service running: use TEST_COURSE_PRICE instead
process.env.COURSE_SERVICE_URL = '';
const WEBHOOK_SECRET = read('WEBHOOK_SECRET');
const JWT_SECRET = read('JWT_SECRET');
process.env.INTERNAL_KEY = 'test-internal-key';

/** A fake Notification service that records what it receives. */
const notifications: { headers: IncomingMessage['headers']; body: any }[] = [];
const notificationServer: Server = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    notifications.push({ headers: req.headers, body: JSON.parse(body) });
    res.writeHead(201, { 'Content-Type': 'application/json' }).end('{}');
  });
});

function signedPost(app: INestApplication, body: object, opts: { secret?: string; timestamp?: number } = {}) {
  const raw = JSON.stringify(body);
  const ts = opts.timestamp ?? Math.floor(Date.now() / 1000);
  const sig = 'sha256=' + createHmac('sha256', opts.secret ?? WEBHOOK_SECRET).update(`${ts}.${raw}`).digest('hex');
  return request(app.getHttpServer())
    .post('/enrollments/webhooks/payment')
    .set('Content-Type', 'application/json')
    .set('x-webhook-timestamp', String(ts))
    .set('x-webhook-signature', sig)
    .send(raw);
}

function paymentEvent(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    eventId: randomUUID(),
    type: 'payment.succeeded',
    paymentId: 'pay-' + randomUUID(),
    userId: 'student-' + randomUUID(),
    courseId: 'course-1',
    amount: 499,
    ...overrides,
  };
}

const isEnrolled = (app: INestApplication, userId: string, courseId: string) =>
  request(app.getHttpServer()).get('/enrollments/check').query({ userId, courseId });

describe('Enrollment service: payment webhook (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;
  const jwt = new JwtService({ secret: JWT_SECRET });

  beforeAll(async () => {
    await new Promise<void>((r) => notificationServer.listen(0, r));
    process.env.NOTIFICATION_URL = `http://localhost:${(notificationServer.address() as AddressInfo).port}`;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ rawBody: true, logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    connection = app.get(getConnectionToken());
    await connection.syncIndexes(); // make sure the unique indexes exist before testing duplicates
  }, 60000);

  afterAll(async () => {
    try {
      // Empty the test collections (the team's database user is not allowed to drop databases)
      if (connection?.name === 'enrollment_test_db') {
        for (const c of await connection.db!.collections()) await c.deleteMany({});
      }
    } finally {
      await app?.close();
      notificationServer.close();
    }
  });

  it('after a paid enrollment, notifies the student through the Notification service contract', async () => {
    const event = paymentEvent();
    notifications.length = 0;
    await signedPost(app, event).expect(200);
    expect(notifications).toHaveLength(1);
    expect(notifications[0].headers['x-internal-key']).toBe('test-internal-key');
    expect(notifications[0].body).toMatchObject({ userIds: [event.userId], title: 'Payment confirmed', type: 'payment' });
  });

  it('GET /enrollments/stats counts active students per course (public, no token)', async () => {
    const courseId = 'stats-course-' + randomUUID();
    await signedPost(app, paymentEvent({ courseId })).expect(200);
    await signedPost(app, paymentEvent({ courseId })).expect(200);
    const one = await request(app.getHttpServer()).get('/enrollments/stats').query({ courseId }).expect(200);
    expect(one.body).toEqual({ courseId, students: 2 });
    const all = await request(app.getHttpServer()).get('/enrollments/stats').expect(200);
    expect(all.body).toEqual(expect.arrayContaining([{ courseId, students: 2 }]));
  });

  it('valid signed "payment.succeeded" webhook enrolls the student', async () => {
    const event = paymentEvent();
    const res = await signedPost(app, event).expect(200);
    expect(res.body).toMatchObject({ received: true, duplicate: false, enrolled: true });

    const check = await isEnrolled(app, event.userId, event.courseId).expect(200);
    expect(check.body).toEqual({ enrolled: true });
  });

  it('the same event delivered twice is processed only once', async () => {
    const event = paymentEvent();
    await signedPost(app, event).expect(200);
    const second = await signedPost(app, event).expect(200);
    expect(second.body).toEqual({ received: true, duplicate: true });

    const count = await connection.collection('enrollments').countDocuments({ userId: event.userId });
    expect(count).toBe(1);
  });

  it('rejects a webhook signed with the wrong secret (401) and enrolls nobody', async () => {
    const event = paymentEvent();
    await signedPost(app, event, { secret: 'not-the-real-secret' }).expect(401);
    const check = await isEnrolled(app, event.userId, event.courseId);
    expect(check.body).toEqual({ enrolled: false });
  });

  it('rejects a webhook without signature headers (401)', async () => {
    await request(app.getHttpServer())
      .post('/enrollments/webhooks/payment')
      .send(paymentEvent())
      .expect(401);
  });

  it('rejects an old (replayed) webhook (401)', async () => {
    const tenMinutesAgo = Math.floor(Date.now() / 1000) - 600;
    await signedPost(app, paymentEvent(), { timestamp: tenMinutesAgo }).expect(401);
  });

  it('"payment.failed" webhook does not enroll the student', async () => {
    const event = paymentEvent({ type: 'payment.failed' });
    const res = await signedPost(app, event).expect(200);
    expect(res.body).toMatchObject({ received: true, enrolled: false });
    const check = await isEnrolled(app, event.userId, event.courseId);
    expect(check.body).toEqual({ enrolled: false });
  });

  it('rejects a correctly signed webhook with an invalid body (400, DTO validation)', async () => {
    await signedPost(app, { ...paymentEvent(), type: 'payment.stolen' }).expect(400);
  });

  it('GET /enrollments/check requires userId and courseId (400)', async () => {
    await request(app.getHttpServer()).get('/enrollments/check').query({ userId: 'x' }).expect(400);
  });

  it('free enrollment is refused for a paid course (400)', async () => {
    const token = await jwt.signAsync({ userId: 'student-free', role: 'student' });
    const res = await request(app.getHttpServer())
      .post('/enrollments')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: 'course-1' })
      .expect(400);
    expect(res.body.message).toContain('/payments/checkout');
  });

  it('only instructors can list a course\'s students (403 for a student)', async () => {
    const token = await jwt.signAsync({ userId: 'student-x', role: 'student' });
    await request(app.getHttpServer())
      .get('/courses/course-1/enrollments')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });
});
