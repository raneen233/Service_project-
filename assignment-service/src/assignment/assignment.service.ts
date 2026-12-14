import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../common/auth';
import {
  CreateAssignmentDto, GradeSubmissionDto, SubmitAssignmentDto, UpdateAssignmentDto,
} from './dto/assignment.dto';
import { Assignment, AssignmentDocument } from './schemas/assignment.schema';
import { Submission, SubmissionDocument } from './schemas/submission.schema';

@Injectable()
export class AssignmentService {
  constructor(
    @InjectModel(Assignment.name) private assignmentModel: Model<AssignmentDocument>,
    @InjectModel(Submission.name) private submissionModel: Model<SubmissionDocument>,
  ) {}

  // ---------- instructor: assignments ----------
  create(dto: CreateAssignmentDto, user: AuthUser) {
    return this.assignmentModel.create({ ...dto, createdBy: user.id });
  }

  async update(id: string, dto: UpdateAssignmentDto, user: AuthUser) {
    this.assertOwner(await this.getOrFail(id), user);
    const a = await this.assignmentModel.findByIdAndUpdate(id, dto, { new: true });
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }

  async remove(id: string, user: AuthUser) {
    this.assertOwner(await this.getOrFail(id), user);
    await this.assignmentModel.findByIdAndDelete(id);
    await this.submissionModel.deleteMany({ assignmentId: id });
    return { deleted: true };
  }

  // ---------- everyone ----------
  findAll(courseId?: string) {
    return this.assignmentModel.find(courseId ? { courseId } : {}).sort({ dueDate: 1 });
  }

  findOne(id: string) {
    return this.getOrFail(id);
  }

  // ---------- student ----------
  async submit(id: string, dto: SubmitAssignmentDto, user: AuthUser) {
    const assignment = await this.getOrFail(id);
    if (new Date() > assignment.dueDate)
      throw new BadRequestException('The deadline has passed');

    const existing = await this.submissionModel.findOne({ assignmentId: id, studentId: user.id });
    if (existing) {
      // the student may re-submit until the instructor grades it
      if (existing.status === 'graded') throw new ConflictException('Already graded');
      existing.content = dto.content;
      existing.fileUrl = dto.fileUrl;
      existing.submittedAt = new Date();
      return existing.save();
    }
    try {
      return await this.submissionModel.create({
        assignmentId: id, courseId: assignment.courseId, studentId: user.id, ...dto,
      });
    } catch (e: any) {
      // two simultaneous first submits: the unique index rejects the second one
      if (e?.code === 11000) throw new ConflictException('You already submitted, try again to update it');
      throw e;
    }
  }

  async mySubmission(id: string, user: AuthUser) {
    const s = await this.submissionModel.findOne({ assignmentId: id, studentId: user.id });
    if (!s) throw new NotFoundException('No submission yet');
    return s;
  }

  // used by the Progress service (member 6)
  submissionsOfStudent(studentId: string, user: AuthUser) {
    if (user.role === 'student' && user.id !== studentId) throw new ForbiddenException();
    return this.submissionModel.find({ studentId }).sort({ submittedAt: -1 });
  }

  // ---------- instructor: grading ----------
  async submissionsOfAssignment(id: string, user: AuthUser) {
    this.assertOwner(await this.getOrFail(id), user);
    return this.submissionModel.find({ assignmentId: id }).sort({ submittedAt: 1 });
  }

  async grade(submissionId: string, dto: GradeSubmissionDto, user: AuthUser) {
    const submission = await this.submissionModel.findById(submissionId);
    if (!submission) throw new NotFoundException('Submission not found');

    const assignment = await this.getOrFail(submission.assignmentId);
    this.assertOwner(assignment, user);
    if (dto.score > assignment.maxScore)
      throw new BadRequestException(`Score cannot exceed ${assignment.maxScore}`);

    submission.score = dto.score;
    submission.feedback = dto.feedback;
    submission.status = 'graded';
    submission.gradedBy = user.id;
    return submission.save();
  }

  // ---------- helpers ----------
  // only the instructor who created the assignment (or an admin) can manage it
  private assertOwner(a: AssignmentDocument, user: AuthUser) {
    if (user.role !== 'admin' && a.createdBy !== user.id)
      throw new ForbiddenException('Not your assignment');
  }

  private async getOrFail(id: string) {
    const a = await this.assignmentModel.findById(id);
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }
}
