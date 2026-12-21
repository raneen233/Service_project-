import {
  ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Review, ReviewDocument } from './review.schema.js';
import { CreateReviewDto } from './create-review.dto.js';
import { UpdateReviewDto } from './update-review.dto.js';
import { EnrollmentClient } from './enrollment.client.js';

@Injectable()
export class ReviewsService {
  constructor(@InjectModel(Review.name) private reviewModel: Model<ReviewDocument>, private readonly enrollmentClient: EnrollmentClient) {}

 async create(dto: CreateReviewDto, user: { userId: string; name?: string }) {
  const enrolled = await this.enrollmentClient.isEnrolled(user.userId, dto.courseId);
  if (!enrolled) throw new ForbiddenException('Only enrolled students can post a review');
  try {
    return await this.reviewModel.create({
      ...dto,
      userId: user.userId,
      authorName: user.name ?? 'Student',
    });
  } catch (error: any) {
    if (error?.code === 11000) throw new ConflictException('You already reviewed this course');
    throw error;
  }
}

  findByCourse(courseId: string) {
    return this.reviewModel.find({ courseId }).sort({ createdAt: -1 }).exec();
  }

async summary(courseId: string) {
  const rows = await this.reviewModel.aggregate<{ _id: number; count: number }>([
    { $match: { courseId } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let sum = 0;
  for (const r of rows) {
    distribution[r._id] = r.count;
    total += r.count;
    sum += r._id * r.count;
  }
  return { courseId, average: total ? sum / total : 0, count: total, distribution };
}

  // SHORT POLLING: the client calls this every few seconds with the serverTime it got last time
  async updates(courseId: string, since?: string) {
    const serverTime = new Date();
    const filter = since ? { courseId, updatedAt: { $gt: new Date(since) } } : { courseId };
    const [newReviews, summary] = await Promise.all([
      this.reviewModel.find(filter).sort({ updatedAt: 1 }).exec(),
      this.summary(courseId),
    ]);
    return { serverTime, summary, newReviews };
  }

  async update(id: string, dto: UpdateReviewDto, userId: string) {
    const review = await this.findOwned(id, userId);
    review.set(dto);
    return review.save();
  }

  async remove(id: string, userId: string) {
    const review = await this.findOwned(id, userId);
    await review.deleteOne();
    return { deleted: true };
  }

  private async findOwned(id: string, userId: string) {
    const review = await this.reviewModel.findById(id).exec();
    if (!review) throw new NotFoundException('Review not found');
    if (review.userId !== userId) throw new ForbiddenException('Not your review');
    return review;
  }
}