import { BadRequestException, NotFoundException } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { RequestLoggerMiddleware } from './request-logger.middleware';
import { TimingInterceptor } from './timing.interceptor';

describe('AllExceptionsFilter', () => {
  const run = (exception: unknown) => {
    const res: any = { headersSent: false, status: jest.fn().mockReturnThis(), json: jest.fn() };
    const host: any = { switchToHttp: () => ({ getResponse: () => res, getRequest: () => ({ url: '/x' }) }) };
    new AllExceptionsFilter().catch(exception, host);
    return res;
  };

  it('keeps the status and message of an HttpException', () => {
    const res = run(new NotFoundException('Quiz not found'));
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json.mock.calls[0][0]).toMatchObject({ statusCode: 404, message: 'Quiz not found', path: '/x' });
  });

  it('keeps the list of validation messages', () => {
    const res = run(new BadRequestException(['title must be a string', 'courseId must be a string']));
    expect(res.json.mock.calls[0][0].message).toEqual(['title must be a string', 'courseId must be a string']);
  });

  it('turns an unknown error into a 500 without leaking details', () => {
    const res = run(new Error('db password is 1234'));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].message).toBe('Internal server error');
  });

  it('does nothing if the response was already sent', () => {
    const res: any = { headersSent: true, status: jest.fn(), json: jest.fn() };
    const host: any = { switchToHttp: () => ({ getResponse: () => res, getRequest: () => ({ url: '/x' }) }) };
    new AllExceptionsFilter().catch(new Error('late'), host);
    expect(res.json).not.toHaveBeenCalled();
  });
});

describe('TimingInterceptor', () => {
  const context = (res: any): any => ({
    switchToHttp: () => ({ getResponse: () => res }),
    getClass: () => class Demo {},
    getHandler: () => function list() {},
  });

  it('adds the X-Response-Time header and returns the same data', async () => {
    const res: any = { headersSent: false, setHeader: jest.fn() };
    const out = await lastValueFrom(new TimingInterceptor().intercept(context(res), { handle: () => of({ ok: 1 }) }));
    expect(out).toEqual({ ok: 1 });
    expect(res.setHeader).toHaveBeenCalledWith('X-Response-Time', expect.stringMatching(/ms$/));
  });

  it('does not touch headers that were already sent (SSE)', async () => {
    const res: any = { headersSent: true, setHeader: jest.fn() };
    await lastValueFrom(new TimingInterceptor().intercept(context(res), { handle: () => of(1) }));
    expect(res.setHeader).not.toHaveBeenCalled();
  });
});

describe('RequestLoggerMiddleware', () => {
  it('calls next() and logs when the response finishes', () => {
    let finish: () => void = () => undefined;
    const res: any = { statusCode: 200, on: (_e: string, cb: () => void) => { finish = cb; } };
    const next = jest.fn();
    new RequestLoggerMiddleware().use({ method: 'GET', originalUrl: '/quizzes' }, res, next);
    expect(next).toHaveBeenCalled();
    expect(() => finish()).not.toThrow();
  });
});
