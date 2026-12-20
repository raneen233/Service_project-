import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true }) email: string;
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true }) passwordHash: string;
  @Prop({ required: true, enum: ['student', 'instructor'], default: 'student' }) role: string;
}

export const UserSchema = SchemaFactory.createForClass(User);