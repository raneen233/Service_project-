import {
  ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Asks the Lesson service (teammate's service, port 3003) whether this user may open a lesson,
 * by calling GET {LESSON_SERVICE_URL}/lessons/:id with the user's own login token.
 * The Lesson service applies the rule itself: instructors always, students only when the
 * Enrollment service says they are enrolled in the lesson's course.
 * So only enrolled students (and instructors) can ask or answer questions on a lesson.
 */
@Injectable()
export class LessonAccessClient {
  private readonly logger = new Logger(LessonAccessClient.name);

  constructor(private readonly config: ConfigService) {}

  async assertCanAccess(lessonId: string, authorization: string): Promise<void> {
    const baseUrl = this.config.get<string>('LESSON_SERVICE_URL');
    if (!baseUrl) {
      // Fail closed: without the Lesson service nobody can be confirmed as enrolled
      this.logger.error('LESSON_SERVICE_URL is not set');
      throw new ServiceUnavailableException('Lesson service not configured');
    }
    let res: Response;
    try {
      res = await fetch(`${baseUrl}/lessons/${encodeURIComponent(lessonId)}`, {
        headers: { Authorization: authorization },
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      this.logger.error('Lesson service unreachable');
      throw new ServiceUnavailableException('Lesson service unreachable');
    }
    if (res.ok) return;
    if (res.status === 403) throw new ForbiddenException('Only students enrolled in this course can take part');
    if (res.status === 404 || res.status === 400) throw new NotFoundException('Lesson not found');
    throw new ServiceUnavailableException('Lesson service error');
  }
}
