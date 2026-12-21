import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Max, Min,
} from 'class-validator';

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

export class ListAssignmentsQuery {
  @IsOptional() @IsString() courseId?: string;
  @IsOptional() @IsString() courseIds?: string;   // comma-separated
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
