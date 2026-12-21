import {
  BadRequestException, ConflictException, ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { AssignmentService } from './assignment.service';

const student = { id: 's1', role: 'student' } as const;
const teacher = { id: 't1', role: 'instructor' } as const;
const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);

const makeAssignment = (extra: any = {}) => ({
  _id: 'a1', courseId: 'c1', dueDate: tomorrow, maxScore: 100, ...extra,
});

function setup(assignment: any = makeAssignment()) {
  const assignmentModel: any = {
    findById: jest.fn().mockResolvedValue(assignment),
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };
  const submissionModel: any = {
    exists: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
    findById: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    find: jest.fn(),
    deleteMany: jest.fn(),
  };
  return { service: new AssignmentService(assignmentModel, submissionModel, { assertCourseExists: jest.fn(), assertEnrolled: jest.fn() } as any), assignmentModel, submissionModel };
}

describe('AssignmentService', () => {
  describe('submit', () => {
    it('rejects a submission after the deadline', async () => {
      const { service, submissionModel } = setup(makeAssignment({ dueDate: new Date(Date.now() - 1000) }));
      await expect(service.submit('a1', { content: 'late' }, student)).rejects.toThrow(BadRequestException);
      expect(submissionModel.create).not.toHaveBeenCalled();
    });

    it('creates the first submission with the course of the assignment', async () => {
      const { service, submissionModel } = setup();
      submissionModel.exists.mockResolvedValue(null);
      submissionModel.create.mockImplementation(async (doc: any) => doc);
      await service.submit('a1', { content: 'hello' }, student);
      expect(submissionModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ assignmentId: 'a1', courseId: 'c1', studentId: 's1', content: 'hello' }),
      );
    });

    it('updates the same submission when the student submits again', async () => {
      const { service, submissionModel } = setup();
      submissionModel.exists.mockResolvedValue({ _id: 'x' });
      submissionModel.findOneAndUpdate.mockResolvedValue({ content: 'v2' });
      const res: any = await service.submit('a1', { content: 'v2' }, student);
      expect(res.content).toBe('v2');
      expect(submissionModel.create).not.toHaveBeenCalled();
      // only a submission that is not graded yet can be replaced
      expect(submissionModel.findOneAndUpdate.mock.calls[0][0].status).toBe('submitted');
    });

    it('refuses to replace a submission that is already graded', async () => {
      const { service, submissionModel } = setup();
      submissionModel.exists.mockResolvedValue({ _id: 'x' });
      submissionModel.findOneAndUpdate.mockResolvedValue(null);
      await expect(service.submit('a1', { content: 'v2' }, student)).rejects.toThrow(ConflictException);
    });

    it('turns a duplicate-key error (two first submissions at once) into a re-submit', async () => {
      const { service, submissionModel } = setup();
      submissionModel.exists.mockResolvedValue(null);
      submissionModel.create.mockRejectedValue({ code: 11000 });
      submissionModel.findOneAndUpdate.mockResolvedValue({ content: 'second' });
      const res: any = await service.submit('a1', { content: 'second' }, student);
      expect(res.content).toBe('second');
    });

    it('lets other errors through', async () => {
      const { service, submissionModel } = setup();
      submissionModel.exists.mockResolvedValue(null);
      submissionModel.create.mockRejectedValue(new Error('database down'));
      await expect(service.submit('a1', { content: 'x' }, student)).rejects.toThrow('database down');
    });
  });

  describe('grade', () => {
    it('rejects a score above the maximum', async () => {
      const { service, submissionModel } = setup();
      submissionModel.findById.mockResolvedValue({ assignmentId: 'a1' });
      await expect(service.grade('sub1', { score: 101 }, teacher)).rejects.toThrow(BadRequestException);
      expect(submissionModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it('saves the score, the feedback and who graded', async () => {
      const { service, submissionModel } = setup();
      submissionModel.findById.mockResolvedValue({ assignmentId: 'a1' });
      submissionModel.findByIdAndUpdate.mockResolvedValue({ status: 'graded' });
      await service.grade('sub1', { score: 90, feedback: 'Good' }, teacher);
      expect(submissionModel.findByIdAndUpdate.mock.calls[0][1].$set).toEqual({
        score: 90, feedback: 'Good', status: 'graded', gradedBy: 't1',
      });
    });

    it('returns 404 for an unknown submission', async () => {
      const { service, submissionModel } = setup();
      submissionModel.findById.mockResolvedValue(null);
      await expect(service.grade('nope', { score: 1 }, teacher)).rejects.toThrow(NotFoundException);
    });
  });

  describe('reading', () => {
    it('students can only read their own submissions', async () => {
      const { service } = setup();
      await expect(service.submissionsOfStudent('someone-else', student)).rejects.toThrow(ForbiddenException);
    });

    it('instructors can read the submissions of any student', async () => {
      const { service, submissionModel } = setup();
      submissionModel.find.mockReturnValue({ sort: () => Promise.resolve([]) });
      await expect(service.submissionsOfStudent('s9', teacher)).resolves.toEqual([]);
    });

    it('returns 404 for the submissions of an unknown assignment', async () => {
      const { service, assignmentModel } = setup();
      assignmentModel.findById.mockResolvedValue(null);
      await expect(service.submissionsOfAssignment('nope')).rejects.toThrow(NotFoundException);
    });

    it('a student without a submission gets 404', async () => {
      const { service, submissionModel } = setup();
      submissionModel.findOne.mockResolvedValue(null);
      await expect(service.mySubmission('a1', student)).rejects.toThrow(NotFoundException);
    });
  });
});
