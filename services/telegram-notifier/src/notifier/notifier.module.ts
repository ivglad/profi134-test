import { Module } from '@nestjs/common';
import { RmqModule } from '../rmq/rmq.module';
import { NotificationProcessingUseCase } from './notification-processing.use-case';
import { NotifierController } from './notifier.controller';
import { TelegramAdapter } from './telegram.adapter';

@Module({
  imports: [RmqModule],
  controllers: [NotifierController],
  providers: [TelegramAdapter, NotificationProcessingUseCase],
})
export class NotifierModule {}
