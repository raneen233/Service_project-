import { IsDateString, IsMongoId, IsOptional } from 'class-validator';

export class UpdatesQueryDto {
  @IsMongoId() courseId: string;
  @IsOptional() @IsDateString() since?: string;
}