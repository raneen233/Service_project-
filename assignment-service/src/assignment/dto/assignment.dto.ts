import { PartialType } from '@nestjs/mapped-types';
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Min } from 'class-validator';

export class CreateAssignmentDto {
  @IsString() @IsNotEmpty() courseId: string;
  @IsString() @IsNotEmpty() title: string;
  @IsOptional() @IsString() description?: string;
  @IsDateString() dueDate: string;
  @IsOptional() @IsInt() @Min(1) maxScore?: number;
}
export class UpdateAssignmentDto extends PartialType(CreateAssignmentDto) {}

export class SubmitAssignmentDto {
  @IsString() @IsNotEmpty() content: string;
  @IsOptional() @IsUrl() fileUrl?: string;
}

export class GradeSubmissionDto {
  @IsInt() @Min(0) score: number;
  @IsOptional() @IsString() feedback?: string;
}
