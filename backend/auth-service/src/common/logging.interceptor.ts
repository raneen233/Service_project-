import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

/**
 * Logs every request: method, path, status and time taken.
 * It never logs request bodies, so passwords and tokens never reach the logs.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const started = Date.now();
    const line = () => `${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`;
    return next.handle().pipe(
      tap({
        next: () => this.logger.log(line()),
        error: (e: { status?: number }) => this.logger.warn(`${req.method} ${req.path} ${e?.status ?? 500} ${Date.now() - started}ms`),
      }),
    );
  }
}
