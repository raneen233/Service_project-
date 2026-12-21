import { NestFactory } from '@nestjs/core';
import { createProxyMiddleware } from 'http-proxy-middleware';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';

const url = (name: string, fallback: string) => process.env[name] ?? fallback;

async function bootstrap() {
  // No body parser: the gateway forwards the request body untouched.
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.enableCors();

  // One log line per request
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () =>
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`),
    );
    next();
  });

  app.use('/health', (_req: Request, res: Response) => res.json({ status: 'ok' }));

  // Service-to-service routes are not for browsers: other services call them directly on
  // the service's own port. Through the gateway anyone could look up who is enrolled where,
  // or post fake payment webhooks.
  app.use(['/api/enrollments/check', '/api/enrollments/webhooks'], (_req: Request, res: Response) =>
    res.status(404).json({ message: 'Not found', statusCode: 404 }),
  );

  const proxy = (pathFilter: string | ((path: string) => boolean), target: string, ws = false) =>
    createProxyMiddleware({
      target,
      changeOrigin: true,
      ws,
      pathFilter,
      pathRewrite: pathFilter === '/socket.io' ? undefined : { '^/api': '' },
      on: {
        error: (_err, _req, res) => {
          if ('writeHead' in res) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ message: 'Service unavailable', statusCode: 502 }));
          }
        },
      },
    });

  // The instructor view lives in the Enrollment service, so it goes before /api/courses
  app.use(
    proxy(
      (path) => /^\/api\/courses\/[^/]+\/enrollments/.test(path),
      url('ENROLLMENT_URL', 'http://localhost:3005'),
    ),
  );

  const services: [string, string][] = [
    ['/api/auth', url('AUTH_URL', 'http://localhost:3013')],
    ['/api/courses', url('COURSE_URL', 'http://localhost:3001')],
    ['/api/reviews', url('REVIEW_URL', 'http://localhost:3002')],
    ['/api/lessons', url('LESSON_URL', 'http://localhost:3003')],
    ['/api/questions', url('QA_URL', 'http://localhost:3004')],
    ['/api/enrollments', url('ENROLLMENT_URL', 'http://localhost:3005')],
    ['/api/payments', url('PAYMENT_URL', 'http://localhost:3006')],
    ['/api/quizzes', url('QUIZ_URL', 'http://localhost:3007')],
    ['/api/assignments', url('ASSIGNMENT_URL', 'http://localhost:3008')],
    ['/api/messages', url('CHAT_URL', 'http://localhost:3009')],
    ['/api/sessions', url('LIVE_SESSION_URL', 'http://localhost:3010')],
    ['/api/progress', url('PROGRESS_URL', 'http://localhost:3011')],
    ['/api/notifications', url('NOTIFICATION_URL', 'http://localhost:3012')],
  ];
  for (const [path, target] of services) app.use(proxy(path, target));

  // WebSocket (Socket.IO) traffic for the chat
  const chatWs = proxy('/socket.io', url('CHAT_URL', 'http://localhost:3009'), true);
  app.use(chatWs);

  const server = await app.listen(process.env.PORT ?? 8080);
  server.on('upgrade', chatWs.upgrade);
}
bootstrap();