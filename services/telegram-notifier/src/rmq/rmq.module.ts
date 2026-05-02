import { Module } from '@nestjs/common';
import { loadNotifierEnv } from '../config/env';
import { RabbitPublisherService } from './rabbit-publisher.service';

@Module({
  providers: [
    {
      provide: 'NOTIFIER_ENV',
      useFactory: loadNotifierEnv,
    },
    {
      provide: RabbitPublisherService,
      useFactory: (env: ReturnType<typeof loadNotifierEnv>) => new RabbitPublisherService(env),
      inject: ['NOTIFIER_ENV'],
    },
  ],
  exports: ['NOTIFIER_ENV', RabbitPublisherService],
})
export class RmqModule {}
