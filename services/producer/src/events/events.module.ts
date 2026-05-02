import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { RmqModule } from '../rmq/rmq.module';

@Module({
  imports: [RmqModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
