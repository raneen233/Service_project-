import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Session, SessionDocument } from './session.schema';
import { CreateSessionDto } from './create-session.dto';
import { UpdateSessionDto } from './update-session.dto';

@Injectable()
export class SessionsService {
  constructor(@InjectModel(Session.name) private model: Model<SessionDocument>) {}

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