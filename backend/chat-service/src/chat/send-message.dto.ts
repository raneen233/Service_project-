import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SendMessageDto {
  @IsString() @IsNotEmpty() courseId: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) text: string;
}