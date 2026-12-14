import { IsNotEmpty, IsString } from 'class-validator';

/** Body of POST /enrollments (free courses only). */
export class CreateEnrollmentDto {
  @IsString() @IsNotEmpty() courseId: string;
}
