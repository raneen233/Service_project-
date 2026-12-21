import { IsIn, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export const PAYMENT_EVENT_TYPES = ['payment.succeeded', 'payment.failed'] as const;

/** Body of the webhook the Payment service sends to POST /enrollments/webhooks/payment. */
export class PaymentWebhookDto {
  @IsString() @IsNotEmpty() eventId: string;
  @IsIn(PAYMENT_EVENT_TYPES) type: (typeof PAYMENT_EVENT_TYPES)[number];
  @IsString() @IsNotEmpty() paymentId: string;
  @IsString() @IsNotEmpty() userId: string;
  @IsString() @IsNotEmpty() courseId: string;
  @IsNumber() @Min(0) amount: number;
}
