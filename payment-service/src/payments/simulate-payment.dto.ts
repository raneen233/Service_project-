import { IsIn } from 'class-validator';

/** Body of POST /payments/:id/simulate: the result chosen on the fake checkout page. */
export class SimulatePaymentDto {
  @IsIn(['success', 'fail']) result: 'success' | 'fail';
}
