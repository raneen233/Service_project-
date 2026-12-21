import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Course and lesson ids are strings made by other services ("c1", an ObjectId, ...). Reject anything odd. */
@Injectable()
export class CourseIdPipe implements PipeTransform<string, string> {
  transform(value: string) {
    const id = String(value).trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new BadRequestException('Invalid id');
    return id;
  }
}
