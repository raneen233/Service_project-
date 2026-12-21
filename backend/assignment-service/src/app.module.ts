import { Controller, Get, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { JwtAuthGuard, Public } from './common/auth';
import { RequestLoggerMiddleware } from './common/request-logger.middleware';
import { TimingInterceptor } from './common/timing.interceptor';
import { AssignmentModule } from './assignment/assignment.module';

@Controller('health')
class HealthController {
  @Public() @Get() ok() { return { service: 'assignment-service', status: 'ok' }; }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ secret: c.get<string>('JWT_SECRET') }),
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ uri: c.get<string>('MONGO_URI') }),
    }),
    AssignmentModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },          // who may enter
    { provide: APP_INTERCEPTOR, useClass: TimingInterceptor },   // wraps every handler
    { provide: APP_FILTER, useClass: AllExceptionsFilter },      // one error format
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');      // first in line
  }
}
