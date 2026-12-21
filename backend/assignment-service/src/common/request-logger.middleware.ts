import { Injectable, Logger, NestMiddleware } from '@nestjs/common';

/**
 * MIDDLEWARE: runs first, before Nest even knows which route will answer.
 * It logs one line for every finished request: method, url, status and time.
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: any, res: any, next: () => void) {
    const start = Date.now();
    res.on('finish', () => {
      this.logger.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
    });
    next();
  }
}
