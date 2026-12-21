import { IsMongoId } from 'class-validator';

export class CourseQueryDto {
  @IsMongoId() courseId: string;
}
