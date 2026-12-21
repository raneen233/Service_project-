import {
  BadRequestException, ConflictException, ForbiddenException, Injectable,
  MessageEvent, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { concatMap, filter, interval, map, merge, Observable, of, Subject } from 'rxjs';
import { AuthUser } from '../common/auth';
import { CreateQuizDto, QuestionDto, SubmitQuizDto, UpdateQuizDto } from './dto/quiz.dto';
import { Attempt, AttemptDocument } from './schemas/attempt.schema';
import { Quiz, QuizDocument } from './schemas/quiz.schema';
import { CourseAccessClient } from './course-access.client';

export const POINTS_PER_CORRECT = 100;   // the leaderboard shows points, attempts keep the correct count
export const GRACE_MS = 10_000;          // allowance for network delay after the deadline
const ALREADY_ANSWERED = 'This question was already answered';
const isDuplicateKey = (e: any) => e?.code === 11000;

@Injectable()
export class QuizService {
  // every change of an attempt is announced here (the message is the quiz id),
  // and the live leaderboard streams listen to it
  private readonly changes = new Subject<string>();

  constructor(
    @InjectModel(Quiz.name) private quizModel: Model<QuizDocument>,
    @InjectModel(Attempt.name) private attemptModel: Model<AttemptDocument>,
    private readonly courses: CourseAccessClient,
  ) {}

  // ---------- instructor ----------
  async create(dto: CreateQuizDto, user: AuthUser) {
    this.validateQuestions(dto.questions);
    await this.courses.assertCourseExists(dto.courseId);
    return this.quizModel.create({ ...dto, createdBy: user.id });
  }

  async update(id: string, dto: UpdateQuizDto) {
    if (dto.courseId) await this.courses.assertCourseExists(dto.courseId);
    if (dto.questions) {
      this.validateQuestions(dto.questions);
      const used = await this.attemptModel.exists({ quizId: id });
      if (used) throw new ConflictException('Cannot change questions after students attempted the quiz');
    }
    const quiz = await this.quizModel.findByIdAndUpdate(id, dto, { new: true });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  async remove(id: string) {
    const quiz = await this.quizModel.findByIdAndDelete(id);
    if (!quiz) throw new NotFoundException('Quiz not found');
    await this.attemptModel.deleteMany({ quizId: id });
    this.changes.next(id);
    return { deleted: true };
  }

  async attemptsOfQuiz(id: string) {
    await this.getOrFail(id);
    await this.finalizeExpired({ quizId: id });
    return this.attemptModel.find({ quizId: id }).sort({ score: -1, updatedAt: 1 });
  }

  // ---------- everyone ----------
  // courseIds: comma-separated list, used by the website to show only the courses a student is enrolled in
  async findAll(courseId?: string, page = 1, limit = 20, courseIds?: string) {
    const filterBy = courseId ? { courseId }
      : courseIds !== undefined ? { courseId: { $in: courseIds.split(',').filter(Boolean) } } : {};
    const quizzes = await this.quizModel
      .find(filterBy).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean();
    // never send the questions in the list, only how many there are
    return quizzes.map(({ questions, ...quiz }) => ({ ...quiz, questionCount: questions.length }));
  }

  async findOne(id: string, user: AuthUser) {
    const quiz = (await this.getOrFail(id)).toObject();
    if (user.role === 'student') {
      // students must never see the correct answers
      quiz.questions = quiz.questions.map(({ text, options }) => ({ text, options })) as any;
    }
    return quiz;
  }

  async leaderboard(id: string) {
    await this.getOrFail(id);
    await this.finalizeExpired({ quizId: id });
    const attempts = await this.attemptModel
      .find({ quizId: id }).sort({ score: -1, updatedAt: 1 }).limit(50).lean();
    return attempts.map((a) => ({
      studentId: a.studentId,
      points: a.score * POINTS_PER_CORRECT,
      score: a.score,
      total: a.total,
      answered: (a.answers || []).filter((x) => x >= 0).length,
      status: a.status,
    }));
  }

  // Server-Sent Events: sends the leaderboard now, after every change, and every 10 s as a safety net
  stream(id: string): Observable<MessageEvent> {
    return merge(
      of(id),
      this.changes.pipe(filter((quizId) => quizId === id)),
      interval(10_000).pipe(map(() => id)),
    ).pipe(concatMap(async () => ({ data: await this.leaderboard(id) }) as MessageEvent));
  }

  // ---------- student: take a quiz ----------
  // 1) start: creates the attempt (and the deadline). Calling it again resumes the same attempt.
  async start(id: string, user: AuthUser) {
    const quiz = await this.getOrFail(id);
    // only students enrolled in the quiz's course may take it (answer/submit need this attempt)
    await this.courses.assertEnrolled(user.id, quiz.courseId);
    await this.finalizeExpired({ quizId: id, studentId: user.id });

    let attempt = await this.attemptModel.findOne({ quizId: id, studentId: user.id });
    if (attempt?.status === 'submitted') throw new ConflictException('You already submitted this quiz');

    if (!attempt) {
      const now = new Date();
      try {
        attempt = await this.attemptModel.create({
          quizId: id,
          courseId: quiz.courseId,
          studentId: user.id,
          answers: new Array(quiz.questions.length).fill(-1),
          total: quiz.questions.length,
          startedAt: now,
          deadlineAt: quiz.durationMinutes ? new Date(now.getTime() + quiz.durationMinutes * 60_000) : null,
        });
        this.changes.next(id);
      } catch (e) {
        if (!isDuplicateKey(e)) throw e;
        // two "start" calls arrived at the same moment: use the attempt the first one created
        attempt = await this.attemptModel.findOne({ quizId: id, studentId: user.id });
      }
    }
    return {
      status: attempt.status,
      startedAt: attempt.startedAt,
      deadlineAt: attempt.deadlineAt,
      serverNow: new Date(),   // lets the browser fix its clock difference
      answers: attempt.answers,
      total: attempt.total,
    };
  }

  // 2) answer: saves one answer and scores it right away (answers are locked once saved)
  async saveAnswer(id: string, index: number, answer: number, user: AuthUser) {
    const quiz = await this.getOrFail(id);
    return this.applyAnswer(quiz, index, answer, user);
  }

  // 3) submit: finishes the attempt. Optional body.answers saves whatever was not saved yet.
  async submit(id: string, dto: SubmitQuizDto, user: AuthUser) {
    const quiz = await this.getOrFail(id);
    await this.finalizeExpired({ quizId: id, studentId: user.id });

    const existing = await this.attemptModel.findOne({ quizId: id, studentId: user.id });
    if (!existing) {
      if (quiz.durationMinutes) throw new BadRequestException('Start the quiz first');
      await this.start(id, user); // untimed quiz sent in one go
    }

    if (dto.answers) {
      if (dto.answers.length !== quiz.questions.length)
        throw new BadRequestException(`Expected ${quiz.questions.length} answers`);
      dto.answers.forEach((a, i) => {
        // -1 means the question was skipped (counts as wrong)
        if (a < -1 || a >= quiz.questions[i].options.length)
          throw new BadRequestException(`Answer ${i + 1} is out of range`);
      });
      for (let i = 0; i < dto.answers.length; i++) {
        if (dto.answers[i] < 0) continue;
        try {
          await this.applyAnswer(quiz, i, dto.answers[i], user);
        } catch (e) {
          // an answer that was already saved earlier is fine, anything else is a real problem
          if (!(e instanceof ConflictException && e.message === ALREADY_ANSWERED)) throw e;
        }
      }
    }

    // only one request can move the attempt from in_progress to submitted
    const done = await this.attemptModel.findOneAndUpdate(
      { quizId: id, studentId: user.id, status: 'in_progress' },
      { $set: { status: 'submitted', submittedAt: new Date() } },
      { new: true },
    );
    if (!done) throw new ConflictException('You already submitted this quiz');
    this.changes.next(id);
    return { score: done.score, total: done.total, percentage: Math.round((done.score / done.total) * 100) };
  }

  async myAttempt(id: string, user: AuthUser) {
    await this.finalizeExpired({ quizId: id, studentId: user.id });
    const attempt = await this.attemptModel.findOne({ quizId: id, studentId: user.id });
    if (!attempt) throw new NotFoundException('No attempt yet');
    return attempt;
  }

  // used by the Progress service (member 6): finished quiz scores of one student
  async attemptsOfStudent(studentId: string, user: AuthUser) {
    if (user.role === 'student' && user.id !== studentId) throw new ForbiddenException();
    await this.finalizeExpired({ studentId });
    return this.attemptModel
      .find({ studentId, status: { $ne: 'in_progress' } })
      .sort({ createdAt: -1 });
  }

  // ---------- helpers ----------
  private async applyAnswer(quiz: QuizDocument, index: number, answer: number, user: AuthUser) {
    const question = quiz.questions[index];
    if (!question) throw new BadRequestException('Question not found');
    if (answer < 0 || answer >= question.options.length) throw new BadRequestException('Answer is out of range');

    // ONE atomic step: the question must still be unanswered ( -1 ), the attempt still open
    // and the time not over. So an answer can never be counted twice or changed.
    const attempt = await this.attemptModel.findOneAndUpdate(
      {
        quizId: quiz._id.toString(),
        studentId: user.id,
        status: 'in_progress',
        [`answers.${index}`]: -1,
        $or: [{ deadlineAt: null }, { deadlineAt: { $gte: new Date(Date.now() - GRACE_MS) } }],
      } as any,
      {
        $set: { [`answers.${index}`]: answer },
        $inc: { score: question.correctIndex === answer ? 1 : 0 },
      } as any,
      { new: true },
    );
    if (!attempt) return this.explainAnswerFailure(quiz._id.toString(), user);

    this.changes.next(quiz._id.toString());
    return { answered: attempt.answers.filter((a) => a >= 0).length, total: attempt.total };
  }

  private async explainAnswerFailure(quizId: string, user: AuthUser): Promise<never> {
    const attempt = await this.attemptModel.findOne({ quizId, studentId: user.id });
    if (!attempt) throw new BadRequestException('Start the quiz first');
    if (attempt.status === 'submitted') throw new ConflictException('Quiz already submitted');
    if (attempt.deadlineAt && Date.now() > new Date(attempt.deadlineAt).getTime() + GRACE_MS)
      throw new BadRequestException('Time is over');
    throw new ConflictException(ALREADY_ANSWERED);
  }

  // attempts whose time ran out (and were never submitted) are closed with the score they reached
  private finalizeExpired(extra: Record<string, any> = {}) {
    return this.attemptModel.updateMany(
      { ...extra, status: 'in_progress', deadlineAt: { $lt: new Date(Date.now() - GRACE_MS) } } as any,
      { $set: { status: 'submitted', submittedAt: new Date() } },
    );
  }

  private async getOrFail(id: string) {
    const quiz = await this.quizModel.findById(id);
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  private validateQuestions(questions: QuestionDto[]) {
    questions.forEach((q, i) => {
      if (q.correctIndex >= q.options.length)
        throw new BadRequestException(`Question ${i + 1}: correctIndex is outside the options`);
    });
  }
}
