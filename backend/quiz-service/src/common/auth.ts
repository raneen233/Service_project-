import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
  SetMetadata, UnauthorizedException, createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

export type Role = 'student' | 'instructor' | 'admin';
export interface AuthUser { id: string; role: Role }

const ROLES: Role[] = ['student', 'instructor', 'admin'];
export const TEACHER: Role[] = ['instructor', 'admin'];
export const Public = () => SetMetadata('isPublic', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest().user,
);

/**
 * Verifies the JWT itself (same secret as the Authentication Service), so the
 * service stays safe even if it is called directly and not through the gateway.
 * Token payload must contain `userId` and `role` (same as the other services).
 * Then checks the @Roles(...) of the route.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private reflector: Reflector, private jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('isPublic', targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Missing token');

    let payload: { userId?: string; role?: string };
    try {
      payload = await this.jwt.verifyAsync(header.slice(7));
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (!payload.userId || !ROLES.includes(payload.role as Role))
      throw new UnauthorizedException('Invalid token payload');

    const role = payload.role as Role;
    req.user = { id: String(payload.userId), role } as AuthUser;
    const allowed = this.reflector.getAllAndOverride<Role[]>('roles', targets);
    if (allowed && !allowed.includes(role)) throw new ForbiddenException('Not allowed');
    return true;
  }
}
