import { IsDateString, IsOptional } from 'class-validator';

export class WaitAnswersDto {
  @IsOptional() @IsDateString() since?: string;
}