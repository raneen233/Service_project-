import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

/**
 * INTERCEPTOR: wraps the route handler (before and after it).
 * It measures how long the handler took and sends it back in the X-Response-Time header.
 * For the live leaderboard (SSE) the headers are already sent, so it only logs.
 */
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Timing');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const res = context.switchToHttp().getResponse();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const ms = Date.now() - start;
          if (!res.headersSent) res.setHeader('X-Response-Time', `${ms}ms`);
          this.logger.debug(`${handler} took ${ms}ms`);
        },
      }),
    );
  }
}
