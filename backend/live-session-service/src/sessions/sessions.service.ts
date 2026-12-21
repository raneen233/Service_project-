import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Session, SessionDocument } from './session.schema.js';
import { CreateSessionDto } from './create-session.dto.js';
import { UpdateSessionDto } from './update-session.dto.js';
import { EnrollmentClient } from './enrollment.client.js';

export type Viewer = { userId: string; role: string } | undefined;

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(Session.name) private model: Model<SessionDocument>,
    private readonly enrollmentClient: EnrollmentClient,
  ) {}

  /**
   * The meeting link is only for instructors/admins and students enrolled in the course
   * (checked with the Enrollment service). Everyone else sees the session without the link.
   */
  private async present(sessions: SessionDocument[], viewer: Viewer) {
    const staff = viewer?.role === 'instructor' || viewer?.role === 'admin';
    const enrolled = new Map<string, Promise<boolean>>(); // one check per course
    return Promise.all(
      sessions.map(async (doc) => {
        const s = doc.toObject();
        let allowed = staff;
        if (!allowed && viewer?.role === 'student') {
          if (!enrolled.has(s.courseId)) enrolled.set(s.courseId, this.enrollmentClient.isEnrolled(viewer.userId, s.courseId));
          allowed = await enrolled.get(s.courseId)!;
        }
        if (allowed) return { ...s, locked: false };
        const { meetingUrl: _hidden, ...rest } = s;
        return { ...rest, locked: true };
      }),
    );
  }

  async findAllForViewer(viewer: Viewer, courseId?: string) {
    return this.present(await this.findAll(courseId), viewer);
  }

  async findOneForViewer(id: string, viewer: Viewer) {
    return (await this.present([await this.findOne(id)], viewer))[0];
  }

  create(dto: CreateSessionDto, instructorId: string) {
    return this.model.create({ ...dto, instructorId });
  }

  findAll(courseId?: string) {
    return this.model.find(courseId ? { courseId } : {}).sort({ startsAt: 1 }).exec();
  }

  async findOne(id: string) {
    const session = await this.model.findById(id).exec();
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async update(id: string, dto: UpdateSessionDto) {
    const session = await this.model.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async remove(id: string) {
    const session = await this.model.findByIdAndDelete(id).exec();
    if (!session) throw new NotFoundException('Session not found');
    return { deleted: true };
  }
}