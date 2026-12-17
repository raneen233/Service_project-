import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Query of GET /enrollments/stats. Without courseId: every course, most popular first. */
export class EnrollmentStatsDto {
  @IsOptional() @IsString() @IsNotEmpty() courseId?: string;
}
