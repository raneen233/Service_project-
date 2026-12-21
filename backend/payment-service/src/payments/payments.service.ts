import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { Payment, PaymentDocument } from './payment.schema.js';
import { CourseClient } from './course.client.js';
import { WebhookSender } from './webhook.sender.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name) private payments: Model<PaymentDocument>,
    private readonly courseClient: CourseClient,
    private readonly webhookSender: WebhookSender,
    private readonly config: ConfigService,
  ) {}

  /** Step 1: create a pending payment. The price comes from the Course service, never from the browser. */
  async checkout(userId: string, courseId: string) {
    const amount = await this.courseClient.getPrice(courseId);
    if (amount <= 0) {
      throw new BadRequestException('This course is free: enroll directly with POST /enrollments');
    }
    // Clicking "Enroll" twice reuses the same pending payment instead of creating a second one
    const pending = await this.payments.findOne({ userId, courseId, status: 'pending' }).exec();
    if (pending) return pending;
    return this.payments.create({
      userId,
      courseId,
      amount,
      currency: this.config.get<string>('CURRENCY') ?? 'USD',
      status: 'pending',
    });
  }

  /**
   * Step 2: the fake checkout page reports the result (Pay or Decline).
   * The payment is finalized, then the webhook is pushed to the Enrollment service.
   */
  async simulate(id: string, userId: string, result: 'success' | 'fail') {
    const payment = await this.findOwned(id, userId);
    if (payment.status !== 'pending') throw new ConflictException(`Payment is already ${payment.status}`);

    payment.status = result === 'success' ? 'succeeded' : 'failed';
    payment.completedAt = new Date();
    payment.webhookEventId = randomUUID();
    await payment.save();

    return this.deliverWebhook(payment);
  }

  /**
   * Sends the same event again (same eventId). Used to demonstrate that the
   * Enrollment service ignores duplicates, and to retry a delivery that failed.
   */
  async resendWebhook(id: string, userId: string) {
    const payment = await this.findOwned(id, userId);
    if (payment.status === 'pending') throw new ConflictException('Payment is still pending: nothing to send');
    return this.deliverWebhook(payment);
  }

  findMine(userId: string) {
    return this.payments.find({ userId }).sort({ createdAt: -1 }).exec();
  }

  findOne(id: string, userId: string) {
    return this.findOwned(id, userId);
  }

  private async deliverWebhook(payment: PaymentDocument) {
    const result = await this.webhookSender.send({
      eventId: payment.webhookEventId!,
      type: payment.status === 'succeeded' ? 'payment.succeeded' : 'payment.failed',
      paymentId: payment.id,
      userId: payment.userId,
      courseId: payment.courseId,
      amount: payment.amount,
    });

    payment.webhookAttempts += result.attempts;
    if (result.delivered) {
      payment.webhookDelivered = true;
      payment.webhookDeliveredAt = new Date();
      payment.webhookLastError = undefined;
    } else {
      payment.webhookLastError = result.error;
    }
    await payment.save();
    return { payment, webhook: result };
  }

  private async findOwned(id: string, userId: string) {
    const payment = await this.payments.findById(id).exec();
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.userId !== userId) throw new ForbiddenException('This payment belongs to another user');
    return payment;
  }
}
