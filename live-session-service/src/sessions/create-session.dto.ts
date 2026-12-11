import { IsDateString, IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class CreateSessionDto {
  @IsString() @IsNotEmpty() courseId: string;
  @IsString() @IsNotEmpty() title: string;
  @IsDateString() startsAt: string;
  @IsUrl() meetingUrl: string;
  @IsString() @IsNotEmpty() instructorId: string;
}