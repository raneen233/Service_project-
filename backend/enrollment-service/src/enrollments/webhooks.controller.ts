import { Body, Controller, HttpCode, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { PaymentWebhookDto } from './payment-webhook.dto.js';
import { WebhookSignatureGuard } from '../common/webhook-signature.guard.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

/**
 * REAL-TIME FEATURE (webhooks): the Payment service calls this endpoint the moment
 * a payment finishes. Nothing here polls: the event is pushed to us.
 */
@Controller('enrollments/webhooks')
@UseInterceptors(LoggingInterceptor)
export class WebhooksController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post('payment')
  @HttpCode(200) // tells the sender "received", so it does not retry
  @UseGuards(WebhookSignatureGuard)
  receivePaymentEvent(@Body() event: PaymentWebhookDto) {
    return this.enrollmentsService.handlePaymentWebhook(event);
  }
}
