import { UsePipes, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket, MessageBody, OnGatewayConnection, SubscribeMessage,
  WebSocketGateway, WebSocketServer, WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from './messages.service.js';
import { ChatAccessService } from './chat-access.service.js';
import { JoinRoomDto } from './join-room.dto.js';
import { SendMessageDto } from './send-message.dto.js';

@WebSocketGateway({ cors: { origin: '*' } })
@UsePipes(new ValidationPipe({ exceptionFactory: (errors) => new WsException(errors) }))
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly messagesService: MessagesService,
    private readonly access: ChatAccessService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ??
        client.handshake.headers.authorization?.replace('Bearer ', '');
      client.data.user = await this.jwtService.verifyAsync(token);
    } catch {
      client.emit('error', { message: 'Unauthorized' });
      client.disconnect();
    }
  }

  @SubscribeMessage('joinRoom')
  async joinRoom(@ConnectedSocket() client: Socket, @MessageBody() dto: JoinRoomDto) {
    // students must be enrolled in the course; instructors and admins may join every room
    if (!(await this.access.canAccess(client.data.user, dto.courseId))) {
      throw new WsException('Not enrolled in this course');
    }
    await client.join(dto.courseId);
    return { joined: dto.courseId };
  }

  @SubscribeMessage('sendMessage')
  async sendMessage(@ConnectedSocket() client: Socket, @MessageBody() dto: SendMessageDto) {
    if (!client.rooms.has(dto.courseId)) throw new WsException('Join the room first');
    const message = await this.messagesService.create({
      courseId: dto.courseId,
      userId: client.data.user.userId,
      text: dto.text,
    });
    this.server.to(dto.courseId).emit('newMessage', message);
    return { sent: true };
  }
}