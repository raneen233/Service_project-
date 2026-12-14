import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Protects the webhook endpoint. Only the Payment service knows WEBHOOK_SECRET,
 * so only it can produce a valid signature. A request with a missing, wrong or
 * old signature is rejected before it reaches the controller.
 *
 * Headers sent by the Payment service:
 *   x-webhook-timestamp: unix time in seconds
 *   x-webhook-signature: sha256=<hex HMAC of "<timestamp>.<raw body>">
 */
@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  private readonly logger = new Logger(WebhookSignatureGuard.name);
  private static readonly MAX_AGE_SECONDS = 5 * 60; // blocks replaying an old captured request

  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const secret = this.config.get<string>('WEBHOOK_SECRET');
    const timestamp: string | undefined = req.headers['x-webhook-timestamp'];
    const signature: string | undefined = req.headers['x-webhook-signature'];
    const rawBody: Buffer | undefined = req.rawBody;

    if (!secret) throw new UnauthorizedException('Webhook secret is not configured');
    if (!timestamp || !signature || !rawBody) {
      this.logger.warn('Rejected webhook: missing signature headers');
      throw new UnauthorizedException('Missing webhook signature');
    }

    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (!Number.isFinite(age) || age > WebhookSignatureGuard.MAX_AGE_SECONDS) {
      this.logger.warn('Rejected webhook: timestamp too old');
      throw new UnauthorizedException('Webhook timestamp is too old');
    }

    const expected =
      'sha256=' + createHmac('sha256', secret).update(`${timestamp}.${rawBody.toString('utf8')}`).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    // timingSafeEqual compares in constant time, so the signature can't be guessed byte by byte
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      this.logger.warn('Rejected webhook: invalid signature');
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return true;
  }
}
