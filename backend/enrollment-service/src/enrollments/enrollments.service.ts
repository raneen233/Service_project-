import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Enrollment, EnrollmentDocument } from './enrollment.schema.js';
import { ProcessedEvent, ProcessedEventDocument } from './processed-event.schema.js';
import { PaymentWebhookDto } from './payment-webhook.dto.js';
import { CourseClient } from './course.client.js';
import { NotificationClient } from './notification.client.js';

const DUPLICATE_KEY = 11000; // MongoDB error code when a unique index is violated

@Injectable()
export class EnrollmentsService {
  private readonly logger = new Logger(EnrollmentsService.name);

  constructor(
    @InjectModel(Enrollment.name) private enrollments: Model<EnrollmentDocument>,
    @InjectModel(ProcessedEvent.name) private events: Model<ProcessedEventDocument>,
    private readonly courseClient: CourseClient,
    private readonly notificationClient: NotificationClient,
  ) {}

  /** Used by teammates' services (Lessons, Chat, Q&A, Live Sessions...) to protect course content. */
  async isEnrolled(userId: string, courseId: string): Promise<boolean> {
    const found = await this.enrollments.exists({ userId, courseId, status: 'active' });
    return found !== null;
  }

  /** Enrollment without payment: allowed only when the course is free. */
  async enrollFree(userId: string, courseId: string) {
    const price = await this.courseClient.getPrice(courseId);
    if (price > 0) {
      throw new BadRequestException(
        `This course costs ${price}. Pay for it first through the Payment service (POST /payments/checkout).`,
      );
    }
    const existing = await this.enrollments.findOne({ userId, courseId }).exec();
    if (existing?.status === 'active') throw new ConflictException('Already enrolled in this course');

    const enrollment = await this.activate(userId, courseId, 'free');
    const name = (await this.courseClient.getCourse(courseId))?.title ?? `course ${courseId}`;
    await this.notificationClient.notify(userId, 'Enrollment confirmed', `You are now enrolled in ${name}.`, 'course');
    return enrollment;
  }

  /**
   * The student's enrollments, each with its course details (name, category, price) asked
   * from the Course service: one request per distinct course, all at the same time.
   */
  async findMine(userId: string) {
    const list = await this.enrollments.find({ userId }).sort({ createdAt: -1 }).lean().exec();
    const ids = [...new Set(list.map((e) => e.courseId))];
    const details = await Promise.all(ids.map((id) => this.courseClient.getCourse(id)));
    const byId = new Map(ids.map((id, i) => [id, details[i]]));
    return list.map((e) => ({ ...e, course: byId.get(e.courseId) ?? null }));
  }

  findByCourse(courseId: string) {
    return this.enrollments.find({ courseId, status: 'active' }).sort({ createdAt: 1 }).exec();
  }

  /**
   * Public numbers: how many students are enrolled per course (most popular first).
   * Only counts are returned, never who is enrolled.
   */
  async stats(courseId?: string) {
    const rows = await this.enrollments
      .aggregate<{ _id: string; students: number }>([
        { $match: { status: 'active', ...(courseId ? { courseId } : {}) } },
        { $group: { _id: '$courseId', students: { $sum: 1 } } },
        { $sort: { students: -1, _id: 1 } },
        { $limit: 50 },
      ])
      .exec();
    const list = rows.map((r) => ({ courseId: r._id, students: r.students }));
    if (courseId) return list[0] ?? { courseId, students: 0 };
    return list;
  }

  async findOne(id: string, user: { userId: string; role: string }) {
    const enrollment = await this.enrollments.findById(id).exec();
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    if (user.role !== 'instructor' && enrollment.userId !== user.userId) {
      throw new ForbiddenException('This enrollment belongs to another user');
    }
    return enrollment;
  }

  async cancel(id: string, userId: string) {
    const enrollment = await this.enrollments.findById(id).exec();
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    if (enrollment.userId !== userId) throw new ForbiddenException('This enrollment belongs to another user');
    enrollment.status = 'cancelled';
    return enrollment.save();
  }

  /**
   * Handles the webhook sent by the Payment service.
   * Idempotent: the same event delivered twice is processed only once.
   */
  async handlePaymentWebhook(event: PaymentWebhookDto) {
    // 1. Claim the event. The unique index on eventId makes this atomic:
    //    if two copies of the same event arrive together, only one insert succeeds.
    try {
      await this.events.create({ eventId: event.eventId, type: event.type, paymentId: event.paymentId });
    } catch (err: any) {
      if (err?.code === DUPLICATE_KEY) {
        this.logger.log(`Webhook ${event.eventId} already processed: ignored (duplicate)`);
        return { received: true, duplicate: true };
      }
      throw err;
    }

    this.logger.log(`Webhook received: ${event.type} for payment ${event.paymentId}`);
    try {
      if (event.type === 'payment.failed') {
        return { received: true, duplicate: false, enrolled: false };
      }
      const enrollment = await this.activate(event.userId, event.courseId, 'paid', event.paymentId);
      this.logger.log(`Student ${event.userId} enrolled in course ${event.courseId} (enrollment ${enrollment.id})`);
      const name = (await this.courseClient.getCourse(event.courseId))?.title ?? `course ${event.courseId}`;
      await this.notificationClient.notify(
        event.userId,
        'Payment confirmed',
        `Payment confirmed. You are enrolled in ${name}.`,
        'payment',
      );
      return { received: true, duplicate: false, enrolled: true, enrollmentId: enrollment.id };
    } catch (err) {
      // 2. Processing failed: release the claim so the Payment service's retry can process it again
      await this.events.deleteOne({ eventId: event.eventId });
      throw err;
    }
  }

  /** Creates the enrollment, or reactivates a cancelled one (the unique index allows one per user and course). */
  private async activate(userId: string, courseId: string, source: 'free' | 'paid', paymentId?: string) {
    const enrollment = await this.enrollments
      .findOneAndUpdate(
        { userId, courseId },
        { $set: { status: 'active', source, ...(paymentId ? { paymentId } : {}) } },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();
    return enrollment!;
  }
}
