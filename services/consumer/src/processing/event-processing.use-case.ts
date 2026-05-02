import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEnvelope } from '../common/event-envelope';
import { ConsumerEnv } from '../config/env';
import { RabbitPublisherService } from '../rmq/rabbit-publisher.service';
import { ConsumerService } from './consumer.service';

export type ProcessingDecision = 'ack' | 'nack';

@Injectable()
export class EventProcessingUseCase {
  private readonly logger = new Logger(EventProcessingUseCase.name);

  constructor(
    private readonly service: ConsumerService,
    private readonly publisher: RabbitPublisherService,
    @Inject('CONSUMER_ENV') private readonly env: ConsumerEnv,
  ) {}

  async process(event: EventEnvelope): Promise<ProcessingDecision> {
    try {
      const notification = this.service.buildNotification(event);
      await this.publisher.publishNotification(notification);
      this.logger.log(`Event processed successfully eventId=${event.eventId}`);
      return 'ack';
    } catch (error) {
      const err = error as Error;
      const nextRetry = event.retryCount + 1;

      if (nextRetry <= this.env.consumeMaxRetries) {
        await this.publisher.publishRetryEvent(event, nextRetry);
        this.logger.warn(
          `Event processing failed, republished for retry=${nextRetry}, eventId=${event.eventId}, error=${err.message}`,
        );
        return 'ack';
      }

      this.logger.error(
        `Event moved to DLQ after ${event.retryCount} retries, eventId=${event.eventId}, error=${err.message}`,
      );
      return 'nack';
    }
  }
}
