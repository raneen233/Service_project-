import { Type } from 'class-transformer';
import { IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class SetLessonsDto {
  @IsArray() @IsString({ each: true }) @IsNotEmpty({ each: true })
  lessonIds: string[];
}

export class RecordScoreDto {
  @IsString() @IsNotEmpty() studentId: string;
  @IsString() @IsNotEmpty() courseId: string;
  @IsIn(['quiz', 'assignment']) type: 'quiz' | 'assignment';
  @IsString() @IsNotEmpty() refId: string;
  @IsNumber() @Min(0) score: number;
  @IsNumber() @Min(1) maxScore: number;
}

export class LeaderboardQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit?: number;
}
