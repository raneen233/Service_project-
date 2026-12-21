import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** The course details Enrollment shows with each enrollment (all from the Course service). */
export type CourseInfo = { title: string; category: string; price: number; color?: string };

/**
 * Asks the Course service (a teammate's service) about a course.
 * Contract: GET {COURSE_SERVICE_URL}/courses/:id  ->  { title, category, price, color, ... }
 * Used for the price (free enrollment check) and for the course name and details
 * shown with each enrollment (GET /enrollments/me) and in notifications.
 */
@Injectable()
export class CourseClient {
  private readonly logger = new Logger(CourseClient.name);

  constructor(private readonly config: ConfigService) {}

  /**
   * Course details for display. Never throws: if the Course service is down or the course
   * no longer exists, the enrollment is still returned, just without details (null).
   */
  async getCourse(courseId: string): Promise<CourseInfo | null> {
    const baseUrl = this.config.get<string>('COURSE_SERVICE_URL');
    if (!baseUrl) return null;
    try {
      const res = await fetch(`${baseUrl}/courses/${encodeURIComponent(courseId)}`, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) return null;
      const c = await res.json();
      return { title: c.title, category: c.category, price: Number(c.price ?? 0), color: c.color };
    } catch {
      this.logger.warn(`Course service unreachable: no details for course ${courseId}`);
      return null;
    }
  }

  async getPrice(courseId: string): Promise<number> {
    const baseUrl = this.config.get<string>('COURSE_SERVICE_URL');
    if (!baseUrl) return Number(this.config.get<string>('TEST_COURSE_PRICE') ?? 0); // temporary until the Course service is ready
    let res: Response;
    try {
      // Time limit: if the Course service hangs, fail after 3 s instead of hanging this request too
      res = await fetch(`${baseUrl}/courses/${encodeURIComponent(courseId)}`, { signal: AbortSignal.timeout(3000) });
    } catch {
      this.logger.error('Course service unreachable');
      throw new ServiceUnavailableException('Course service unreachable');
    }
    // 400 = not a valid course id for the Course service, 404 = no such course
    if (res.status === 404 || res.status === 400) throw new NotFoundException('Course not found');
    if (!res.ok) throw new ServiceUnavailableException('Course service error');
    const course = await res.json();
    return Number(course.price ?? 0);
  }
}
