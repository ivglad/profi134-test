import { Module } from '@nestjs/common';
import { RmqModule } from '../rmq/rmq.module';
import { ConsumerController } from './consumer.controller';
import { ConsumerService } from './consumer.service';
import { EventProcessingUseCase } from './event-processing.use-case';

@Module({
  imports: [RmqModule],
  controllers: [ConsumerController],
  providers: [ConsumerService, EventProcessingUseCase],
})
export class ProcessingModule {}
