import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Asks the Enrollment service (port 3005) whether a student is enrolled in a course.
 * Contract: GET {ENROLLMENT_SERVICE_URL}/enrollments/check?userId=&courseId= -> { enrolled: boolean }
 * Fails closed: if the service is missing or down, the student is treated as not enrolled.
 */
@Injectable()
export class EnrollmentClient {
  private readonly logger = new Logger(EnrollmentClient.name);

  constructor(private readonly config: ConfigService) {}

  async isEnrolled(userId: string, courseId: string): Promise<boolean> {
    const baseUrl = this.config.get<string>('ENROLLMENT_SERVICE_URL');
    if (!baseUrl) {
      this.logger.error('ENROLLMENT_SERVICE_URL is not set');
      return false;
    }
    try {
      const res = await fetch(
        `${baseUrl}/enrollments/check?userId=${encodeURIComponent(userId)}&courseId=${encodeURIComponent(courseId)}`,
        { signal: AbortSignal.timeout(3000) },
      );
      if (!res.ok) return false;
      const data = await res.json();
      return data.enrolled === true;
    } catch {
      this.logger.error('Enrollment service unreachable');
      return false;
    }
  }
}
