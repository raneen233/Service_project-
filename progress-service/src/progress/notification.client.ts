import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Integration with the Notification service (same member). Never blocks progress saving. */
@Injectable()
export class NotificationClient {
  private readonly logger = new Logger(NotificationClient.name);

  constructor(private readonly config: ConfigService) {}

  async notify(userId: string, title: string, message: string) {
    const url = this.config.get<string>('NOTIFICATION_URL');
    if (!url) return;
    try {
      const res = await fetch(`${url}/notifications`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-key': this.config.get<string>('INTERNAL_KEY') ?? '',
        },
        body: JSON.stringify({ userIds: [userId], title, message, type: 'progress' }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) this.logger.warn(`Notification failed: ${res.status}`);
    } catch (e: any) {
      this.logger.warn(`Notification failed: ${e.message}`);
    }
  }
}
