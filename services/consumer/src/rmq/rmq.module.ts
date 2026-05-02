import { Module } from '@nestjs/common';
import { loadConsumerEnv } from '../config/env';
import { RabbitPublisherService } from './rabbit-publisher.service';

@Module({
  providers: [
    {
      provide: 'CONSUMER_ENV',
      useFactory: loadConsumerEnv,
    },
    {
      provide: RabbitPublisherService,
      useFactory: (env: ReturnType<typeof loadConsumerEnv>) => new RabbitPublisherService(env),
      inject: ['CONSUMER_ENV'],
    },
  ],
  exports: ['CONSUMER_ENV', RabbitPublisherService],
})
export class RmqModule {}
