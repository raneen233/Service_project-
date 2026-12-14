import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Asks the Notification service (a teammate's service) to notify a user.
 * Assumed contract, to confirm with the Notification service owner:
 *   POST {NOTIFICATION_SERVICE_URL}/notifications  { userId, type, message }
 * A failed notification never cancels an enrollment: it is only logged.
 */
@Injectable()
export class NotificationClient {
  private readonly logger = new Logger(NotificationClient.name);

  constructor(private readonly config: ConfigService) {}

  async notify(userId: string, type: string, message: string): Promise<void> {
    const baseUrl = this.config.get<string>('NOTIFICATION_SERVICE_URL');
    if (!baseUrl) {
      this.logger.log(`(Notification service not configured) to ${userId}: ${message}`);
      return;
    }
    try {
      const res = await fetch(`${baseUrl}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, type, message }),
      });
      if (!res.ok) this.logger.warn(`Notification service answered ${res.status}`);
    } catch {
      this.logger.error('Notification service unreachable');
    }
  }
}
