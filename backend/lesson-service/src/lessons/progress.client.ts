import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lesson, LessonDocument } from './lesson.schema.js';

/**
 * Tells the Progress service (teammate's service, port 3011) which lessons each course has,
 * so it can compute "3 of 10 lessons = 30%".
 * Contract: PUT {PROGRESS_SERVICE_URL}/progress/courses/:courseId/lessons
 *           header x-internal-key: INTERNAL_KEY, body { lessonIds: string[] }
 * Called after every lesson create / update / delete, and once at startup for all courses.
 * Failures are only logged: a lesson change never fails because Progress is down.
 */
@Injectable()
export class ProgressClient implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProgressClient.name);

  constructor(
    private readonly config: ConfigService,
    @InjectModel(Lesson.name) private readonly lessons: Model<LessonDocument>,
  ) {}

  /** At startup, send every course's lesson list (covers lessons created before this sync existed). */
  onApplicationBootstrap() {
    if (!this.config.get<string>('PROGRESS_SERVICE_URL')) return;
    void this.lessons
      .distinct('courseId')
      .exec()
      .then((courseIds: string[]) => Promise.all(courseIds.map((id) => this.syncCourse(id))))
      .catch((e) => this.logger.warn(`Startup sync with Progress failed: ${e.message}`));
  }

  async syncCourse(courseId: string): Promise<void> {
    const baseUrl = this.config.get<string>('PROGRESS_SERVICE_URL');
    if (!baseUrl) return; // not configured: Progress is simply not told
    try {
      const docs = await this.lessons.find({ courseId }).sort({ order: 1 }).select('_id').exec();
      const res = await fetch(`${baseUrl}/progress/courses/${encodeURIComponent(courseId)}/lessons`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-key': this.config.get<string>('INTERNAL_KEY') ?? '',
        },
        body: JSON.stringify({ lessonIds: docs.map((d) => String(d._id)) }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) this.logger.warn(`Progress service refused the lesson list for ${courseId}: ${res.status}`);
    } catch (e) {
      this.logger.warn(`Progress service unreachable: ${(e as Error).message}`);
    }
  }
}
