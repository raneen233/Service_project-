import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../common/auth';
import { CreateQuizDto, QuestionDto, SubmitQuizDto, UpdateQuizDto } from './dto/quiz.dto';
import { Attempt, AttemptDocument } from './schemas/attempt.schema';
import { Quiz, QuizDocument } from './schemas/quiz.schema';

@Injectable()
export class QuizService {
  constructor(
    @InjectModel(Quiz.name) private quizModel: Model<QuizDocument>,
    @InjectModel(Attempt.name) private attemptModel: Model<AttemptDocument>,
  ) {}

  // ---------- instructor ----------
  create(dto: CreateQuizDto, user: AuthUser) {
    this.validateQuestions(dto.questions);
    return this.quizModel.create({ ...dto, createdBy: user.id });
  }

  async update(id: string, dto: UpdateQuizDto, user: AuthUser) {
    this.assertOwner(await this.getOrFail(id), user);
    if (dto.questions) {
      this.validateQuestions(dto.questions);
      const used = await this.attemptModel.exists({ quizId: id });
      if (used) throw new ConflictException('Cannot change questions after students attempted the quiz');
    }
    const quiz = await this.quizModel.findByIdAndUpdate(id, dto, { new: true });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  async remove(id: string, user: AuthUser) {
    this.assertOwner(await this.getOrFail(id), user);
    await this.quizModel.findByIdAndDelete(id);
    await this.attemptModel.deleteMany({ quizId: id });
    return { deleted: true };
  }

  async attemptsOfQuiz(id: string, user: AuthUser) {
    this.assertOwner(await this.getOrFail(id), user);
    return this.attemptModel.find({ quizId: id }).sort({ score: -1 });
  }

  // ---------- everyone ----------
  findAll(courseId?: string) {
    const filter = courseId ? { courseId } : {};
    return this.quizModel.find(filter).select('-questions').sort({ createdAt: -1 });
  }

  async findOne(id: string, user: AuthUser) {
    const quiz = (await this.getOrFail(id)).toObject();
    if (user.role === 'student') {
      // students must never see the correct answers
      quiz.questions = quiz.questions.map(({ text, options }) => ({ text, options })) as any;
    }
    return quiz;
  }

  // ---------- student ----------
  async submit(id: string, dto: SubmitQuizDto, user: AuthUser) {
    const quiz = await this.getOrFail(id);

    if (dto.answers.length !== quiz.questions.length)
      throw new BadRequestException(`Expected ${quiz.questions.length} answers`);
    dto.answers.forEach((a, i) => {
      if (a < 0 || a >= quiz.questions[i].options.length)
        throw new BadRequestException(`Answer ${i + 1} is out of range`);
    });

    if (await this.attemptModel.exists({ quizId: id, studentId: user.id }))
      throw new ConflictException('You already submitted this quiz');

    const score = quiz.questions.reduce(
      (sum, q, i) => sum + (q.correctIndex === dto.answers[i] ? 1 : 0), 0,
    );
    const total = quiz.questions.length;

    try {
      await this.attemptModel.create({
        quizId: id, courseId: quiz.courseId, studentId: user.id,
        answers: dto.answers, score, total,
      });
    } catch (e: any) {
      // two simultaneous submits: the unique index rejects the second one
      if (e?.code === 11000) throw new ConflictException('You already submitted this quiz');
      throw e;
    }
    return { score, total, percentage: Math.round((score / total) * 100) };
  }

  async myAttempt(id: string, user: AuthUser) {
    const attempt = await this.attemptModel.findOne({ quizId: id, studentId: user.id });
    if (!attempt) throw new NotFoundException('No attempt yet');
    return attempt;
  }

  // used by the Progress service (member 6): all quiz scores of one student
  async attemptsOfStudent(studentId: string, user: AuthUser) {
    if (user.role === 'student' && user.id !== studentId) throw new ForbiddenException();
    return this.attemptModel.find({ studentId }).sort({ createdAt: -1 });
  }

  // ---------- helpers ----------
  private async getOrFail(id: string) {
    const quiz = await this.quizModel.findById(id);
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  // only the instructor who created the quiz (or an admin) can manage it
  private assertOwner(quiz: QuizDocument, user: AuthUser) {
    if (user.role !== 'admin' && quiz.createdBy !== user.id)
      throw new ForbiddenException('Not your quiz');
  }

  private validateQuestions(questions: QuestionDto[]) {
    questions.forEach((q, i) => {
      if (q.correctIndex >= q.options.length)
        throw new BadRequestException(`Question ${i + 1}: correctIndex is outside the options`);
    });
  }
}
