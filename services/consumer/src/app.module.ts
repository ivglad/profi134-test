import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health/health.controller';
import { ProcessingModule } from './processing/processing.module';
import { RmqModule } from './rmq/rmq.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), RmqModule, ProcessingModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
