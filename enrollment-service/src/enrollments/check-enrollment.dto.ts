import { IsNotEmpty, IsString } from 'class-validator';

/** Query of GET /enrollments/check, called by teammates' services. */
export class CheckEnrollmentDto {
  @IsString() @IsNotEmpty() userId: string;
  @IsString() @IsNotEmpty() courseId: string;
}
