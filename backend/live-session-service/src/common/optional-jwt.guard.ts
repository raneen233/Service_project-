import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

/**
 * Like JwtAuthGuard, but for public routes: a valid token sets req.user, while a missing or
 * invalid token simply leaves the visitor anonymous instead of answering 401.
 * Used so the session pages stay public but the meeting link is shown only to the right people.
 */
@Injectable()
export class OptionalJwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];
    if (header?.startsWith('Bearer ')) {
      try {
        req.user = await this.jwtService.verifyAsync(header.slice(7));
      } catch {
        req.user = undefined; // expired or forged: treat as anonymous
      }
    }
    return true;
  }
}
