import {
  Body, Controller, Get, Param, Post, Req, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { CreateCheckoutDto } from './create-checkout.dto.js';
import { SimulatePaymentDto } from './simulate-payment.dto.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { LoggingInterceptor } from '../common/logging.interceptor.js';

@Controller('payments')
@UseInterceptors(LoggingInterceptor)
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  @Roles('student')
  checkout(@Body() dto: CreateCheckoutDto, @Req() req: any) {
    return this.paymentsService.checkout(req.user.userId, dto.courseId);
  }

  @Get('me')
  findMine(@Req() req: any) {
    return this.paymentsService.findMine(req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.paymentsService.findOne(id, req.user.userId);
  }

  @Post(':id/simulate')
  @Roles('student')
  simulate(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: SimulatePaymentDto, @Req() req: any) {
    return this.paymentsService.simulate(id, req.user.userId, dto.result);
  }

  @Post(':id/resend-webhook')
  @Roles('student')
  resendWebhook(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.paymentsService.resendWebhook(id, req.user.userId);
  }
}
