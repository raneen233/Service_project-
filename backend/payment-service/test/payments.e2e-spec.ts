import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Connection } from 'mongoose';
import { createHmac } from 'crypto';
import { createServer, IncomingMessage, Server } from 'http';
import { AddressInfo } from 'net';
import { readFileSync } from 'fs';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

// The tests use a separate database (payment_test_db) that is deleted at the end
const env = readFileSync(`${import.meta.dirname}/../.env`, 'utf8');
const read = (key: string) => env.match(new RegExp(`^${key}=(.*)$`, 'm'))![1].trim();
process.env.MONGO_URI = read('MONGO_URI').replace('/payment_db?', '/payment_test_db?');
process.env.TEST_COURSE_PRICE = '499';
// Tests must not depend on the Course service running: use TEST_COURSE_PRICE instead
process.env.COURSE_SERVICE_URL = '';
const WEBHOOK_SECRET = read('WEBHOOK_SECRET');
const JWT_SECRET = read('JWT_SECRET');

/** A fake Enrollment service that records the webhooks it receives. */
interface Received { headers: IncomingMessage['headers']; body: string }
let received: Received[] = [];
let nextStatuses: number[] = []; // statuses to answer with, in order (then 200)

describe('Payment service: checkout and webhook sending (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;
  let receiver: Server;
  const jwt = new JwtService({ secret: JWT_SECRET });
  const tokenFor = (userId: string, role = 'student') => jwt.sign({ userId, role });

  beforeAll(async () => {
    receiver = createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        received.push({ headers: req.headers, body });
        res.writeHead(nextStatuses.shift() ?? 200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ received: true }));
      });
    });
    await new Promise<void>((r) => receiver.listen(0, r));
    process.env.ENROLLMENT_WEBHOOK_URL = `http://localhost:${(receiver.address() as AddressInfo).port}/enrollments/webhooks/payment`;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    connection = app.get(getConnectionToken());
  }, 60000);

  beforeEach(() => {
    received = [];
    nextStatuses = [];
  });

  afterAll(async () => {
    try {
      // Empty the test collections (the team's database user is not allowed to drop databases)
      if (connection?.name === 'payment_test_db') {
        for (const c of await connection.db!.collections()) await c.deleteMany({});
      }
    } finally {
      await app?.close();
      receiver?.close();
    }
  });

  function checkout(userId: string, courseId = 'course-1') {
    return request(app.getHttpServer())
      .post('/payments/checkout')
      .set('Authorization', `Bearer ${tokenFor(userId)}`)
      .send({ courseId });
  }

  it('checkout without a login token is refused (401)', async () => {
    await request(app.getHttpServer()).post('/payments/checkout').send({ courseId: 'c' }).expect(401);
  });

  it('checkout creates a pending payment with the price from the course (not from the browser)', async () => {
    const res = await checkout('student-a').expect(201);
    expect(res.body).toMatchObject({ status: 'pending', amount: 499, userId: 'student-a' });
    const again = await checkout('student-a').expect(201);
    expect(again.body._id).toBe(res.body._id); // reuses the pending payment
  });

  it('a successful payment pushes a correctly signed webhook to the Enrollment service', async () => {
    const pay = (await checkout('student-b').expect(201)).body;
    const res = await request(app.getHttpServer())
      .post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${tokenFor('student-b')}`)
      .send({ result: 'success' })
      .expect(201);

    expect(res.body.payment).toMatchObject({ status: 'succeeded', webhookDelivered: true, webhookAttempts: 1 });
    expect(received).toHaveLength(1);

    const { headers, body } = received[0];
    const expected = 'sha256=' +
      createHmac('sha256', WEBHOOK_SECRET).update(`${headers['x-webhook-timestamp']}.${body}`).digest('hex');
    expect(headers['x-webhook-signature']).toBe(expected);
    expect(JSON.parse(body)).toMatchObject({
      type: 'payment.succeeded', paymentId: pay._id, userId: 'student-b', courseId: 'course-1', amount: 499,
    });
  });

  it('a declined payment sends "payment.failed"', async () => {
    const pay = (await checkout('student-c').expect(201)).body;
    await request(app.getHttpServer())
      .post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${tokenFor('student-c')}`)
      .send({ result: 'fail' })
      .expect(201);
    expect(JSON.parse(received[0].body).type).toBe('payment.failed');
  });

  it('a payment cannot be completed twice (409)', async () => {
    const pay = (await checkout('student-d').expect(201)).body;
    const token = tokenFor('student-d');
    await request(app.getHttpServer()).post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${token}`).send({ result: 'success' }).expect(201);
    await request(app.getHttpServer()).post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${token}`).send({ result: 'success' }).expect(409);
  });

  it('retries when the Enrollment service answers with a server error', async () => {
    nextStatuses = [500];
    const pay = (await checkout('student-e').expect(201)).body;
    const res = await request(app.getHttpServer())
      .post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${tokenFor('student-e')}`)
      .send({ result: 'success' })
      .expect(201);
    expect(received).toHaveLength(2);
    expect(res.body.payment).toMatchObject({ webhookDelivered: true, webhookAttempts: 2 });
  }, 15000);

  it('resending reuses the same eventId (so the receiver can detect the duplicate)', async () => {
    const pay = (await checkout('student-f').expect(201)).body;
    const token = tokenFor('student-f');
    await request(app.getHttpServer()).post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${token}`).send({ result: 'success' }).expect(201);
    await request(app.getHttpServer()).post(`/payments/${pay._id}/resend-webhook`)
      .set('Authorization', `Bearer ${token}`).expect(201);
    expect(received).toHaveLength(2);
    expect(JSON.parse(received[0].body).eventId).toBe(JSON.parse(received[1].body).eventId);
  });

  it('a student cannot see or pay for another student\'s payment (403)', async () => {
    const pay = (await checkout('student-g').expect(201)).body;
    await request(app.getHttpServer()).post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${tokenFor('intruder')}`).send({ result: 'success' }).expect(403);
  });

  it('validates input: bad result (400) and bad payment id (400)', async () => {
    const pay = (await checkout('student-h').expect(201)).body;
    const token = tokenFor('student-h');
    await request(app.getHttpServer()).post(`/payments/${pay._id}/simulate`)
      .set('Authorization', `Bearer ${token}`).send({ result: 'maybe' }).expect(400);
    await request(app.getHttpServer()).get('/payments/not-an-id')
      .set('Authorization', `Bearer ${token}`).expect(400);
  });
});
