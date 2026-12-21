import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBooleanString, IsIn, IsInt,
  IsNotEmpty, IsOptional, IsString, MaxLength, Min,
} from 'class-validator';
import { NOTIFICATION_TYPES } from '../schemas/notification.schema';

export class SendNotificationDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(1000)
  @IsString({ each: true }) @IsNotEmpty({ each: true })
  userIds: string[];

  @IsString() @IsNotEmpty() @MaxLength(150) title: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) message: string;
  @IsOptional() @IsIn(NOTIFICATION_TYPES) type?: string;
}

export class ListNotificationsDto {
  @IsOptional() @IsBooleanString() unread?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}
