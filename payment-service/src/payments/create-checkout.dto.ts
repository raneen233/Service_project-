import { IsNotEmpty, IsString } from 'class-validator';

/** Body of POST /payments/checkout. The price is never sent by the browser: it comes from the Course service. */
export class CreateCheckoutDto {
  @IsString() @IsNotEmpty() courseId: string;
}
