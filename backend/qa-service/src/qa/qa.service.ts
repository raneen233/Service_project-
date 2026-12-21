import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter } from 'events';
import { Model } from 'mongoose';
import { Question, QuestionDocument } from './question.schema.js';
import { Answer, AnswerDocument } from './answer.schema.js';
import { CreateQuestionDto } from './create-question.dto.js';
import { CreateAnswerDto } from './create-answer.dto.js';
import { LessonAccessClient } from './lesson-access.client.js';

@Injectable()
export class QaService {
  private readonly events = new EventEmitter();

  constructor(
    @InjectModel(Question.name) private questionModel: Model<QuestionDocument>,
    @InjectModel(Answer.name) private answerModel: Model<AnswerDocument>,
    private readonly lessonAccess: LessonAccessClient,
  ) {
    this.events.setMaxListeners(0);
  }

  async createQuestion(dto: CreateQuestionDto, userId: string, authorization: string) {
    await this.lessonAccess.assertCanAccess(dto.lessonId, authorization); // enrolled students and instructors only
    return this.questionModel.create({ ...dto, userId });
  }

  findQuestions(lessonId?: string) {
    return this.questionModel.find(lessonId ? { lessonId } : {}).sort({ createdAt: -1 }).exec();
  }

  async findQuestion(id: string) {
    const question = await this.questionModel.findById(id).exec();
    if (!question) throw new NotFoundException('Question not found');
    return question;
  }

  async removeQuestion(id: string) {
    const question = await this.questionModel.findByIdAndDelete(id).exec();
    if (!question) throw new NotFoundException('Question not found');
    await this.answerModel.deleteMany({ questionId: id }).exec();
    return { deleted: true };
  }

  async createAnswer(questionId: string, dto: CreateAnswerDto, userId: string, authorization: string) {
    const question = await this.findQuestion(questionId);
    await this.lessonAccess.assertCanAccess(question.lessonId, authorization); // enrolled students and instructors only
    const answer = await this.answerModel.create({ questionId, userId, text: dto.text });
    this.events.emit(questionId, answer); // wakes up waiting (long polling) requests
    return answer;
  }

  findAnswers(questionId: string) {
    return this.answerModel.find({ questionId }).sort({ createdAt: 1 }).exec();
  }

  // LONG POLLING: hold the request until a new answer arrives or the timeout passes
  async waitForAnswers(questionId: string, since: Date, timeoutMs = 25000) {
    await this.findQuestion(questionId);

    const existing = await this.answerModel
      .find({ questionId, createdAt: { $gt: since } })
      .sort({ createdAt: 1 })
      .exec();
    if (existing.length > 0) return existing;

    return new Promise<Answer[]>((resolve) => {
      const onNewAnswer = (answer: Answer) => {
        clearTimeout(timer);
        resolve([answer]);
      };
      const timer = setTimeout(() => {
        this.events.off(questionId, onNewAnswer);
        resolve([]); // timeout: the client asks again
      }, timeoutMs);
      this.events.once(questionId, onNewAnswer);
    });
  }
}