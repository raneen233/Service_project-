import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type ScoreItem = { type: 'quiz' | 'assignment'; refId: string; courseId: string; score: number; maxScore: number };

/**
 * Integration with teammates' services (all calls forward the student's own token,
 * so those services apply their normal rules). A failure only skips that source.
 */
@Injectable()
export class TeammateClients {
  private readonly logger = new Logger(TeammateClients.name);
  constructor(private readonly config: ConfigService) {}

  private async getJson(url: string, bearer: string): Promise<any[]> {
    try {
      const res = await fetch(url, { headers: { authorization: bearer }, signal: AbortSignal.timeout(4000) });
      if (!res.ok) { this.logger.warn(`${url} answered ${res.status}`); return []; }
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e: any) {
      this.logger.warn(`${url} unreachable: ${e.message}`);
      return [];
    }
  }

  /** Quiz service (Member 4): GET /quizzes/student/:studentId/attempts */
  async quizScores(studentId: string, bearer: string): Promise<ScoreItem[]> {
    const base = this.config.get<string>('QUIZ_SERVICE_URL');
    if (!base) return [];
    const list = await this.getJson(`${base}/quizzes/student/${studentId}/attempts`, bearer);
    return list.map((a) => ({
      type: 'quiz' as const, refId: String(a.quizId), courseId: String(a.courseId),
      score: a.score, maxScore: a.total,
    }));
  }

  /** Assignment service: GET /assignments/student/:studentId/submissions (only graded ones count) */
  async assignmentScores(studentId: string, bearer: string): Promise<ScoreItem[]> {
    const base = this.config.get<string>('ASSIGNMENT_SERVICE_URL');
    if (!base) return [];
    const list = await this.getJson(`${base}/assignments/student/${studentId}/submissions`, bearer);
    return list
      .filter((s) => s.status === 'graded' && typeof s.score === 'number')
      .map((s) => ({
        type: 'assignment' as const, refId: String(s.assignmentId), courseId: String(s.courseId),
        score: s.score, maxScore: Number(s.maxScore) || 100,
      }));
  }
}
