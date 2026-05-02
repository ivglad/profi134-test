import { Module } from '@nestjs/common';
import { loadProducerEnv } from '../config/env';
import { RabbitPublisherService } from './rabbitmq.publisher.service';

@Module({
  providers: [
    {
      provide: 'PRODUCER_ENV',
      useFactory: loadProducerEnv,
    },
    {
      provide: RabbitPublisherService,
      useFactory: (env: ReturnType<typeof loadProducerEnv>) => new RabbitPublisherService(env),
      inject: ['PRODUCER_ENV'],
    },
  ],
  exports: ['PRODUCER_ENV', RabbitPublisherService],
})
export class RmqModule {}
