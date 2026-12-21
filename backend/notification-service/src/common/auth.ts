import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
  SetMetadata, UnauthorizedException, createParamDecorator,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

export type Role = 'student' | 'instructor' | 'admin' | 'service';
export interface AuthUser { id: string; role: Role }

const USER_ROLES: Role[] = ['student', 'instructor', 'admin'];
export const Public = () => SetMetadata('isPublic', true);
/** Lets a route (the SSE stream) read the JWT from ?token=, because EventSource cannot set headers. */
export const AllowQueryToken = () => SetMetadata('allowQueryToken', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest().user,
);

/**
 * Accepts either a user JWT (same secret as the Authentication Service,
 * payload { userId, role }) or another service calling with x-internal-key.
 * Then checks the @Roles(...) of the route.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('isPublic', targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const key = req.headers['x-internal-key'];
    const internalKey = this.config.get<string>('INTERNAL_KEY');

    if (key && internalKey && key === internalKey) {
      req.user = { id: 'service', role: 'service' } as AuthUser;
    } else {
      const header: string | undefined = req.headers['authorization'];
      const queryOk = this.reflector.getAllAndOverride<boolean>('allowQueryToken', targets);
      const raw = header?.startsWith('Bearer ')
        ? header.slice(7)
        : queryOk && typeof req.query?.token === 'string' ? req.query.token : null;
      if (!raw) throw new UnauthorizedException('Missing token');
      let payload: { userId?: string; role?: string };
      try {
        payload = await this.jwt.verifyAsync(raw);
      } catch {
        throw new UnauthorizedException('Invalid or expired token');
      }
      if (!payload.userId || !USER_ROLES.includes(payload.role as Role))
        throw new UnauthorizedException('Invalid token payload');
      req.user = { id: String(payload.userId), role: payload.role as Role } as AuthUser;
    }

    const allowed = this.reflector.getAllAndOverride<Role[]>('roles', targets);
    if (allowed && !allowed.includes(req.user.role)) throw new ForbiddenException('Not allowed');
    return true;
  }
}
