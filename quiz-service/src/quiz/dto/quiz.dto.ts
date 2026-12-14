import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsString, Min, ValidateNested,
} from 'class-validator';

export class QuestionDto {
  @IsString() @IsNotEmpty() text: string;
  @IsArray() @ArrayMinSize(2) @IsString({ each: true }) options: string[];
  @IsInt() @Min(0) correctIndex: number;
}

export class CreateQuizDto {
  @IsString() @IsNotEmpty() courseId: string;
  @IsString() @IsNotEmpty() title: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => QuestionDto)
  questions: QuestionDto[];
}

export class UpdateQuizDto extends PartialType(CreateQuizDto) {}

export class SubmitQuizDto {
  @IsArray() @IsInt({ each: true }) answers: number[];
}
