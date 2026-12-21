import {
  BadRequestException, ForbiddenException, Injectable, Logger, ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Checks with the Course and Enrollment services that work is tied to a real course
 * and that a student is enrolled in it. Both checks fail closed.
 * Contracts:
 *   GET {COURSE_SERVICE_URL}/courses/:id                                    -> 200 if the course exists
 *   GET {ENROLLMENT_SERVICE_URL}/enrollments/check?userId=&courseId=        -> { enrolled: boolean }
 */
@Injectable()
export class CourseAccessClient {
  private readonly logger = new Logger(CourseAccessClient.name);

  constructor(private readonly config: ConfigService) {}

  /** Instructors may only create quizzes/assignments for courses that exist in the Course service. */
  async assertCourseExists(courseId: string): Promise<void> {
    const baseUrl = this.config.get<string>('COURSE_SERVICE_URL');
    if (!baseUrl) {
      this.logger.error('COURSE_SERVICE_URL is not set');
      throw new ServiceUnavailableException('Course service is not configured');
    }
    let res: Response;
    try {
      res = await fetch(`${baseUrl}/courses/${encodeURIComponent(courseId)}`, { signal: AbortSignal.timeout(3000) });
    } catch {
      this.logger.error('Course service unreachable');
      throw new ServiceUnavailableException('Course service is unavailable');
    }
    if (res.status === 400 || res.status === 404) throw new BadRequestException('Course not found');
    if (!res.ok) throw new ServiceUnavailableException('Course service is unavailable');
  }

  /** Students may only take work of courses they are enrolled in. */
  async assertEnrolled(userId: string, courseId: string): Promise<void> {
    const baseUrl = this.config.get<string>('ENROLLMENT_SERVICE_URL');
    if (!baseUrl) {
      this.logger.error('ENROLLMENT_SERVICE_URL is not set');
      throw new ServiceUnavailableException('Enrollment service is not configured');
    }
    let enrolled = false;
    try {
      const res = await fetch(
        `${baseUrl}/enrollments/check?userId=${encodeURIComponent(userId)}&courseId=${encodeURIComponent(courseId)}`,
        { signal: AbortSignal.timeout(3000) },
      );
      if (!res.ok) throw new Error(`status ${res.status}`);
      enrolled = (await res.json()).enrolled === true;
    } catch (e) {
      this.logger.error(`Enrollment service unreachable (${(e as Error).message})`);
      throw new ServiceUnavailableException('Enrollment service is unavailable');
    }
    if (!enrolled) throw new ForbiddenException('Enroll in this course first');
  }
}
