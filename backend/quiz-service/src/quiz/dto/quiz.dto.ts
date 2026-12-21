import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, ValidateNested,
} from 'class-validator';

export class QuestionDto {
  @IsString() @IsNotEmpty() text: string;
  @IsArray() @ArrayMinSize(2) @IsString({ each: true }) options: string[];
  @IsInt() @Min(0) correctIndex: number;
}

export class CreateQuizDto {
  @IsString() @IsNotEmpty() courseId: string;
  @IsString() @IsNotEmpty() title: string;
  @IsOptional() @IsInt() @Min(1) durationMinutes?: number;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => QuestionDto)
  questions: QuestionDto[];
}

export class UpdateQuizDto extends PartialType(CreateQuizDto) {}

// one answer, saved while the student moves to the next question
export class AnswerDto {
  @IsInt() answer: number;
}

// "answers" is optional: it lets the final submit also save the answers that were not saved yet
export class SubmitQuizDto {
  @IsOptional() @IsArray() @IsInt({ each: true }) answers?: number[];
}

export class ListQuizzesQuery {
  @IsOptional() @IsString() courseId?: string;
  @IsOptional() @IsString() courseIds?: string;   // comma-separated
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
