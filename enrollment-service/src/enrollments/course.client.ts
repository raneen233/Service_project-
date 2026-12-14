import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Asks the Course service (a teammate's service) for a course's price.
 * Assumed contract, to confirm with the Course service owner:
 *   GET {COURSE_SERVICE_URL}/courses/:id  ->  { price: number, ... }
 * Until that service exists, TEST_COURSE_PRICE from .env is used.
 */
@Injectable()
export class CourseClient {
  private readonly logger = new Logger(CourseClient.name);

  constructor(private readonly config: ConfigService) {}

  async getPrice(courseId: string): Promise<number> {
    const baseUrl = this.config.get<string>('COURSE_SERVICE_URL');
    if (!baseUrl) return Number(this.config.get<string>('TEST_COURSE_PRICE') ?? 0); // temporary until the Course service is ready
    let res: Response;
    try {
      res = await fetch(`${baseUrl}/courses/${encodeURIComponent(courseId)}`);
    } catch {
      this.logger.error('Course service unreachable');
      throw new ServiceUnavailableException('Course service unreachable');
    }
    if (res.status === 404) throw new NotFoundException('Course not found');
    if (!res.ok) throw new ServiceUnavailableException('Course service error');
    const course = await res.json();
    return Number(course.price ?? 0);
  }
}
