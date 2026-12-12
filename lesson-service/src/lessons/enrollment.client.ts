import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EnrollmentClient {
  private readonly logger = new Logger(EnrollmentClient.name);

  constructor(private readonly config: ConfigService) {}

  async isEnrolled(userId: string, courseId: string): Promise<boolean> {
    const baseUrl = this.config.get<string>('ENROLLMENT_SERVICE_URL');
    if (!baseUrl) return true; // temporary until Member 3's service is ready
    try {
      const res = await fetch(`${baseUrl}/enrollments/check?userId=${userId}&courseId=${courseId}`);
      if (!res.ok) return false;
      const data = await res.json();
      return data.enrolled === true;
    } catch {
      this.logger.error('Enrollment service unreachable');
      return false;
    }
  }
}