import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Asks the Notification service (teammate's service, port 3008) to notify a user.
 * Its contract (notification-service/src/notifications):
 *   POST {NOTIFICATION_URL}/notifications
 *   header x-internal-key: INTERNAL_KEY      (service-to-service key shared by the team)
 *   body   { userIds: string[], title, message, type }
 * A failed notification never cancels an enrollment: it is only logged.
 */
@Injectable()
export class NotificationClient {
  private readonly logger = new Logger(NotificationClient.name);

  constructor(private readonly config: ConfigService) {}

  async notify(userId: string, title: string, message: string, type: 'payment' | 'course'): Promise<void> {
    const baseUrl = this.config.get<string>('NOTIFICATION_URL');
    if (!baseUrl) {
      this.logger.log(`(NOTIFICATION_URL not set) to ${userId}: ${title}. ${message}`);
      return;
    }
    try {
      const res = await fetch(`${baseUrl}/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-key': this.config.get<string>('INTERNAL_KEY') ?? '',
        },
        body: JSON.stringify({ userIds: [userId], title, message, type }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) this.logger.log(`Notification sent to ${userId}: ${title}`);
      else this.logger.warn(`Notification service answered ${res.status}`);
    } catch (err: any) {
      this.logger.warn(`Notification service unreachable: ${err?.message ?? err}`);
    }
  }
}
