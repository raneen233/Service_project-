import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, finalize } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const start = Date.now();
    return next.handle().pipe(
      // finalize also fires when an SSE client disconnects, so a stream is logged once, at its end
      finalize(() => this.logger.log(`${req.method} ${req.url.split('?')[0]} - ${Date.now() - start}ms`)),
    );
  }
}
