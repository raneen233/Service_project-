import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { Message, MessageSchema } from './message.schema.js';
import { MessagesController } from './messages.controller.js';
import { MessagesService } from './messages.service.js';
import { ChatGateway } from './chat.gateway.js';
import { EnrollmentClient } from './enrollment.client.js';
import { ChatAccessService } from './chat-access.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get<string>('JWT_SECRET') }),
    }),
  ],
  controllers: [MessagesController],
  providers: [ChatGateway, MessagesService, EnrollmentClient, ChatAccessService],
})
export class ChatModule {}