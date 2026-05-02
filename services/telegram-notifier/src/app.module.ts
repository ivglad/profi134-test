import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health/health.controller';
import { NotifierModule } from './notifier/notifier.module';
import { RmqModule } from './rmq/rmq.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), RmqModule, NotifierModule],
  controllers: [HealthController],
})
export class AppModule {}
