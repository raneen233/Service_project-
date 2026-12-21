import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../common/auth';
import { CourseAccessClient } from './course-access.client';
import {
  CreateAssignmentDto, GradeSubmissionDto, SubmitAssignmentDto, UpdateAssignmentDto,
} from './dto/assignment.dto';
import { Assignment, AssignmentDocument } from './schemas/assignment.schema';
import { Submission, SubmissionDocument } from './schemas/submission.schema';

const isDuplicateKey = (e: any) => e?.code === 11000;

@Injectable()
export class AssignmentService {
  constructor(
    @InjectModel(Assignment.name) private assignmentModel: Model<AssignmentDocument>,
    @InjectModel(Submission.name) private submissionModel: Model<SubmissionDocument>,
    private readonly courses: CourseAccessClient,
  ) {}

  // ---------- instructor: assignments ----------
  async create(dto: CreateAssignmentDto, user: AuthUser) {
    await this.courses.assertCourseExists(dto.courseId);
    return this.assignmentModel.create({ ...dto, createdBy: user.id });
  }

  async update(id: string, dto: UpdateAssignmentDto) {
    if (dto.courseId) await this.courses.assertCourseExists(dto.courseId);
    const a = await this.assignmentModel.findByIdAndUpdate(id, dto, { new: true });
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }

  async remove(id: string) {
    const a = await this.assignmentModel.findByIdAndDelete(id);
    if (!a) throw new NotFoundException('Assignment not found');
    await this.submissionModel.deleteMany({ assignmentId: id });
    return { deleted: true };
  }

  // ---------- everyone ----------
  // courseIds: comma-separated list, used by the website to show only the courses a student is enrolled in
  findAll(courseId?: string, page = 1, limit = 20, courseIds?: string) {
    const filterBy = courseId ? { courseId }
      : courseIds !== undefined ? { courseId: { $in: courseIds.split(',').filter(Boolean) } } : {};
    return this.assignmentModel
      .find(filterBy)
      .sort({ dueDate: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit);
  }

  findOne(id: string) {
    return this.getOrFail(id);
  }

  // ---------- student ----------
  async submit(id: string, dto: SubmitAssignmentDto, user: AuthUser) {
    const assignment = await this.getOrFail(id);
    // only students enrolled in the assignment's course may submit
    await this.courses.assertEnrolled(user.id, assignment.courseId);
    // the deadline is checked with the SERVER clock, not the student's device
    if (new Date() > assignment.dueDate) throw new BadRequestException('The deadline has passed');

    if (await this.submissionModel.exists({ assignmentId: id, studentId: user.id }))
      return this.resubmit(id, user.id, dto);

    try {
      return await this.submissionModel.create({
        assignmentId: id, courseId: assignment.courseId, studentId: user.id, ...dto,
      });
    } catch (e) {
      if (!isDuplicateKey(e)) throw e;
      // two first submissions arrived at the same moment: the second one becomes a re-submit
      return this.resubmit(id, user.id, dto);
    }
  }

  async mySubmission(id: string, user: AuthUser) {
    const s = await this.submissionModel.findOne({ assignmentId: id, studentId: user.id });
    if (!s) throw new NotFoundException('No submission yet');
    return s;
  }

  // used by the Progress service (member 6)
  async submissionsOfStudent(studentId: string, user: AuthUser) {
    if (user.role === 'student' && user.id !== studentId) throw new ForbiddenException();
    return this.submissionModel.find({ studentId }).sort({ submittedAt: -1 });
  }

  // ---------- instructor: grading ----------
  async submissionsOfAssignment(id: string) {
    await this.getOrFail(id);
    return this.submissionModel.find({ assignmentId: id }).sort({ submittedAt: 1 });
  }

  async grade(submissionId: string, dto: GradeSubmissionDto, user: AuthUser) {
    const submission = await this.submissionModel.findById(submissionId);
    if (!submission) throw new NotFoundException('Submission not found');

    const assignment = await this.getOrFail(submission.assignmentId);
    if (dto.score > assignment.maxScore)
      throw new BadRequestException(`Score cannot exceed ${assignment.maxScore}`);

    return this.submissionModel.findByIdAndUpdate(
      submissionId,
      { $set: { score: dto.score, feedback: dto.feedback ?? null, status: 'graded', gradedBy: user.id } },
      { new: true },
    );
  }

  // ---------- helpers ----------
  // a re-submit only works while the work is not graded (checked inside the same database step)
  private async resubmit(assignmentId: string, studentId: string, dto: SubmitAssignmentDto) {
    const updated = await this.submissionModel.findOneAndUpdate(
      { assignmentId, studentId, status: 'submitted' },
      { $set: { content: dto.content, fileUrl: dto.fileUrl ?? null, submittedAt: new Date() } },
      { new: true },
    );
    if (!updated) throw new ConflictException('Already graded');
    return updated;
  }

  private async getOrFail(id: string) {
    const a = await this.assignmentModel.findById(id);
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }
}
