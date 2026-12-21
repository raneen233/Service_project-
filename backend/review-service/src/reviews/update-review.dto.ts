import { IsInt, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class UpdateReviewDto {
  @ValidateIf((_, value) => value !== undefined) @IsInt() @Min(1) @Max(5) rating?: number;
  @ValidateIf((_, value) => value !== undefined) @IsString() @MaxLength(1000) comment?: string;
}
