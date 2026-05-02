import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventsModule } from './events/events.module';
import { HealthController } from './health/health.controller';
import { RmqModule } from './rmq/rmq.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), RmqModule, EventsModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
