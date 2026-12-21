import { Injectable } from '@nestjs/common';
import { EnrollmentClient } from './enrollment.client.js';

export type ChatUser = { userId: string; role?: string };

/**
 * One rule for the whole chat, used by the live room (WebSocket) and by the message history (HTTP):
 * instructors and admins may open every course room; students only the rooms of courses
 * they are enrolled in (asked to the Enrollment service).
 */
@Injectable()
export class ChatAccessService {
  constructor(private readonly enrollmentClient: EnrollmentClient) {}

  async canAccess(user: ChatUser | undefined, courseId: string): Promise<boolean> {
    if (!user?.userId) return false;
    if (user.role === 'instructor' || user.role === 'admin') return true;
    return this.enrollmentClient.isEnrolled(user.userId, courseId);
  }
}
