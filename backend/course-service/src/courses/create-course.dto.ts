import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateCourseDto {
  @IsString() @IsNotEmpty() @MaxLength(150) title: string;
  @IsString() @IsNotEmpty() @MaxLength(2000) description: string;
  @IsNumber() @Min(0) price: number;
  @IsIn(['Programming', 'Data', 'Security', 'Design']) category: string;
  @IsInt() @Min(0) lessons: number;
  @IsOptional() @IsString() color?: string;
}