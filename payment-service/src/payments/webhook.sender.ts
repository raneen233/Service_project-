import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';

export interface PaymentEvent {
  eventId: string;
  type: 'payment.succeeded' | 'payment.failed';
  paymentId: string;
  userId: string;
  courseId: string;
  amount: number;
}

export interface DeliveryResult {
  delivered: boolean;
  attempts: number;
  response?: unknown;
  error?: string;
}

/**
 * REAL-TIME FEATURE (webhooks), sending side.
 * Pushes a payment event to the Enrollment service as a signed HTTP POST.
 *
 * Signature: HMAC-SHA256 of "<timestamp>.<body>" with WEBHOOK_SECRET, sent in
 * x-webhook-signature. The receiver recomputes it to prove the request is genuine.
 * Retries up to 3 times when the receiver is down or answers with a server error.
 */
@Injectable()
export class WebhookSender {
  private readonly logger = new Logger(WebhookSender.name);
  private static readonly MAX_ATTEMPTS = 3;

  constructor(private readonly config: ConfigService) {}

  sign(body: string, timestamp: number, secret: string): string {
    return 'sha256=' + createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  }

  async send(event: PaymentEvent): Promise<DeliveryResult> {
    const url = this.config.get<string>('ENROLLMENT_WEBHOOK_URL');
    const secret = this.config.get<string>('WEBHOOK_SECRET');
    if (!url || !secret) {
      return { delivered: false, attempts: 0, error: 'ENROLLMENT_WEBHOOK_URL or WEBHOOK_SECRET is not set' };
    }

    const body = JSON.stringify(event);
    let error = '';
    for (let attempt = 1; attempt <= WebhookSender.MAX_ATTEMPTS; attempt++) {
      const timestamp = Math.floor(Date.now() / 1000);
      try {
        this.logger.log(`Sending webhook ${event.type} (event ${event.eventId}), attempt ${attempt}`);
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-webhook-timestamp': String(timestamp),
            'x-webhook-signature': this.sign(body, timestamp, secret),
          },
          body,
          signal: AbortSignal.timeout(5000),
        });
        const response = await res.json().catch(() => undefined);
        if (res.ok) {
          this.logger.log(`Webhook delivered: receiver answered ${res.status} ${JSON.stringify(response)}`);
          return { delivered: true, attempts: attempt, response };
        }
        error = `Receiver answered ${res.status}`;
        // 4xx means the request itself is wrong (e.g. bad signature): sending it again won't help
        if (res.status < 500) break;
      } catch (err: any) {
        error = `Receiver unreachable: ${err?.message ?? err}`;
      }
      this.logger.warn(`Webhook attempt ${attempt} failed: ${error}`);
      if (attempt < WebhookSender.MAX_ATTEMPTS) await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
    this.logger.error(`Webhook not delivered: ${error}`);
    return { delivered: false, attempts: WebhookSender.MAX_ATTEMPTS, error };
  }
}
