import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { QuizService } from './quiz.service';

const student = { id: 's1', role: 'student' } as const;
const teacher = { id: 't1', role: 'instructor' } as const;

// a Mongoose query that can be chained (.sort().limit().lean()) and awaited
const query = (result: any) => {
  const q: any = {};
  ['sort', 'skip', 'limit', 'select'].forEach((m) => (q[m] = () => q));
  q.lean = () => Promise.resolve(result);
  q.then = (res: any, rej: any) => Promise.resolve(result).then(res, rej);
  return q;
};

const makeQuiz = (extra: any = {}) => {
  const data = {
    _id: 'q1',
    courseId: 'c1',
    title: 'Web basics',
    durationMinutes: 0,
    questions: [
      { text: 'Q1', options: ['a', 'b', 'c'], correctIndex: 1 },
      { text: 'Q2', options: ['a', 'b'], correctIndex: 0 },
    ],
    ...extra,
  };
  return { ...data, _id: { toString: () => 'q1' }, toObject: () => JSON.parse(JSON.stringify(data)) };
};

function setup(quiz: any = makeQuiz()) {
  const quizModel: any = {
    findById: jest.fn().mockResolvedValue(quiz),
    create: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    find: jest.fn(),
  };
  const attemptModel: any = {
    updateMany: jest.fn().mockResolvedValue({}),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    create: jest.fn(),
    exists: jest.fn(),
    find: jest.fn(),
    deleteMany: jest.fn(),
  };
  return { service: new QuizService(quizModel, attemptModel, { assertCourseExists: jest.fn(), assertEnrolled: jest.fn() } as any), quizModel, attemptModel };
}

describe('QuizService', () => {
  describe('quiz content', () => {
    it('hides the correct answers from students but not from instructors', async () => {
      const { service } = setup();
      const forStudent: any = await service.findOne('q1', student);
      const forTeacher: any = await service.findOne('q1', teacher);
      expect(forStudent.questions[0].correctIndex).toBeUndefined();
      expect(forTeacher.questions[0].correctIndex).toBe(1);
    });

    it('rejects a question whose correctIndex is outside its options', async () => {
      const { service } = setup();
      const dto: any = { courseId: 'c1', title: 't', questions: [{ text: 'x', options: ['a', 'b'], correctIndex: 5 }] };
      await expect(service.create(dto, teacher)).rejects.toThrow(BadRequestException);
    });

    it('does not allow changing the questions after a student attempted the quiz', async () => {
      const { service, attemptModel } = setup();
      attemptModel.exists.mockResolvedValue({ _id: 'x' });
      const dto: any = { questions: [{ text: 'x', options: ['a', 'b'], correctIndex: 0 }] };
      await expect(service.update('q1', dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('start', () => {
    it('gives timed quizzes a deadline of startedAt + duration', async () => {
      const { service, attemptModel } = setup(makeQuiz({ durationMinutes: 10 }));
      attemptModel.findOne.mockResolvedValue(null);
      attemptModel.create.mockImplementation(async (doc: any) => doc);
      const res: any = await service.start('q1', student);
      const created = attemptModel.create.mock.calls[0][0];
      expect(created.deadlineAt.getTime() - created.startedAt.getTime()).toBe(10 * 60_000);
      expect(created.answers).toEqual([-1, -1]);
      expect(res.deadlineAt).toEqual(created.deadlineAt);
    });

    it('leaves untimed quizzes without a deadline', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne.mockResolvedValue(null);
      attemptModel.create.mockImplementation(async (doc: any) => doc);
      await service.start('q1', student);
      expect(attemptModel.create.mock.calls[0][0].deadlineAt).toBeNull();
    });

    it('resumes the same attempt when two start calls arrive together (duplicate key)', async () => {
      const { service, attemptModel } = setup();
      const existing = { status: 'in_progress', answers: [-1, -1], total: 2, startedAt: new Date(), deadlineAt: null };
      attemptModel.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
      attemptModel.create.mockRejectedValue({ code: 11000 });
      const res: any = await service.start('q1', student);
      expect(res.status).toBe('in_progress');
    });

    it('refuses to start a quiz that was already submitted', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne.mockResolvedValue({ status: 'submitted' });
      await expect(service.start('q1', student)).rejects.toThrow(ConflictException);
    });
  });

  describe('saveAnswer', () => {
    it('adds one point for a correct answer', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOneAndUpdate.mockResolvedValue({ answers: [1, -1], total: 2 });
      const res = await service.saveAnswer('q1', 0, 1, student);
      expect(res).toEqual({ answered: 1, total: 2 });
      expect(attemptModel.findOneAndUpdate.mock.calls[0][1].$inc).toEqual({ score: 1 });
    });

    it('adds no point for a wrong answer', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOneAndUpdate.mockResolvedValue({ answers: [2, -1], total: 2 });
      await service.saveAnswer('q1', 0, 2, student);
      expect(attemptModel.findOneAndUpdate.mock.calls[0][1].$inc).toEqual({ score: 0 });
    });

    it('only accepts a question that is still unanswered (answers are locked)', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOneAndUpdate.mockResolvedValue({ answers: [1, -1], total: 2 });
      await service.saveAnswer('q1', 1, 0, student);
      expect(attemptModel.findOneAndUpdate.mock.calls[0][0]['answers.1']).toBe(-1);
    });

    it('rejects an answer that is out of range without touching the database', async () => {
      const { service, attemptModel } = setup();
      await expect(service.saveAnswer('q1', 0, 7, student)).rejects.toThrow(BadRequestException);
      expect(attemptModel.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('rejects a question that does not exist', async () => {
      const { service } = setup();
      await expect(service.saveAnswer('q1', 9, 0, student)).rejects.toThrow('Question not found');
    });

    it('explains why an answer was refused', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOneAndUpdate.mockResolvedValue(null);

      attemptModel.findOne.mockResolvedValueOnce(null);
      await expect(service.saveAnswer('q1', 0, 1, student)).rejects.toThrow('Start the quiz first');

      attemptModel.findOne.mockResolvedValueOnce({ status: 'submitted' });
      await expect(service.saveAnswer('q1', 0, 1, student)).rejects.toThrow('Quiz already submitted');

      attemptModel.findOne.mockResolvedValueOnce({ status: 'in_progress', deadlineAt: new Date(Date.now() - 60_000) });
      await expect(service.saveAnswer('q1', 0, 1, student)).rejects.toThrow('Time is over');

      attemptModel.findOne.mockResolvedValueOnce({ status: 'in_progress', deadlineAt: null });
      await expect(service.saveAnswer('q1', 0, 1, student)).rejects.toThrow('already answered');
    });
  });

  describe('submit', () => {
    it('finishes the attempt and returns score, total and percentage', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne.mockResolvedValue({ status: 'in_progress' });
      attemptModel.findOneAndUpdate.mockResolvedValue({ score: 1, total: 2 });
      expect(await service.submit('q1', {}, student)).toEqual({ score: 1, total: 2, percentage: 50 });
    });

    it('cannot be submitted twice', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne.mockResolvedValue({ status: 'submitted' });
      attemptModel.findOneAndUpdate.mockResolvedValue(null);
      await expect(service.submit('q1', {}, student)).rejects.toThrow(ConflictException);
    });

    it('needs start() first for a timed quiz', async () => {
      const { service, attemptModel } = setup(makeQuiz({ durationMinutes: 10 }));
      attemptModel.findOne.mockResolvedValue(null);
      await expect(service.submit('q1', {}, student)).rejects.toThrow('Start the quiz first');
    });

    it('checks the number of answers', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne.mockResolvedValue({ status: 'in_progress' });
      await expect(service.submit('q1', { answers: [1] }, student)).rejects.toThrow(BadRequestException);
    });

    it('accepts -1 for a skipped question but not other negative numbers', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne.mockResolvedValue({ status: 'in_progress' });
      attemptModel.findOneAndUpdate.mockResolvedValue({ score: 0, total: 2 });
      await expect(service.submit('q1', { answers: [-1, -1] }, student)).resolves.toBeDefined();
      await expect(service.submit('q1', { answers: [-2, 0] }, student)).rejects.toThrow(BadRequestException);
    });

    it('ignores answers that were already saved earlier', async () => {
      const { service, attemptModel } = setup();
      attemptModel.findOne
        .mockResolvedValueOnce({ status: 'in_progress' })     // submit: existing attempt
        .mockResolvedValueOnce({ status: 'in_progress', deadlineAt: null }); // explain the failed save
      attemptModel.findOneAndUpdate
        .mockResolvedValueOnce(null)                          // saving answer 0: already locked
        .mockResolvedValueOnce({ score: 1, total: 2 });       // finishing the attempt
      const res = await service.submit('q1', { answers: [1, -1] }, student);
      expect(res.score).toBe(1);
    });
  });

  describe('results', () => {
    it('students can only read their own attempts', async () => {
      const { service } = setup();
      await expect(service.attemptsOfStudent('someone-else', student)).rejects.toThrow(ForbiddenException);
    });

    it('instructors can read the attempts of any student, finished ones only', async () => {
      const { service, attemptModel } = setup();
      attemptModel.find.mockReturnValue(query([]));
      await service.attemptsOfStudent('s9', teacher);
      expect(attemptModel.find.mock.calls[0][0]).toEqual({ studentId: 's9', status: { $ne: 'in_progress' } });
    });

    it('the leaderboard turns correct answers into points', async () => {
      const { service, attemptModel } = setup();
      attemptModel.find.mockReturnValue(
        query([{ studentId: 'a', score: 3, total: 8, answers: [1, 1, 1, -1], status: 'in_progress' }]),
      );
      const rows = await service.leaderboard('q1');
      expect(rows[0]).toEqual({ studentId: 'a', points: 300, score: 3, total: 8, answered: 3, status: 'in_progress' });
    });

    it('closes attempts whose time ran out before reading results', async () => {
      const { service, attemptModel } = setup();
      attemptModel.find.mockReturnValue(query([]));
      await service.leaderboard('q1');
      const filterUsed = attemptModel.updateMany.mock.calls[0][0];
      expect(filterUsed.status).toBe('in_progress');
      expect(filterUsed.deadlineAt.$lt).toBeInstanceOf(Date);
    });
  });
});
