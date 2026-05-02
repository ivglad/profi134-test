import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationEnvelope } from '../common/notification-envelope';
import { TelegramNotifierEnv } from '../config/env';
import { RabbitPublisherService } from '../rmq/rabbit-publisher.service';
import { TelegramAdapter } from './telegram.adapter';

export type NotifierDecision = 'ack' | 'nack';

@Injectable()
export class NotificationProcessingUseCase {
  private readonly logger = new Logger(NotificationProcessingUseCase.name);

  constructor(
    private readonly telegramAdapter: TelegramAdapter,
    private readonly publisher: RabbitPublisherService,
    @Inject('NOTIFIER_ENV') private readonly env: TelegramNotifierEnv,
  ) {}

  async process(notification: NotificationEnvelope): Promise<NotifierDecision> {
    try {
      await this.telegramAdapter.send(notification);
      this.logger.log(`Notification sent for eventId=${notification.eventId}`);
      return 'ack';
    } catch (error) {
      const err = error as Error;
      const nextRetry = (notification.retryCount ?? 0) + 1;

      if (nextRetry <= this.env.consumeMaxRetries) {
        await this.publisher.publishRetry(notification, nextRetry);
        this.logger.warn(
          `Notification failed, republished retry=${nextRetry}, eventId=${notification.eventId}, error=${err.message}`,
        );
        return 'ack';
      }

      this.logger.error(
        `Notification moved to DLQ after retries, eventId=${notification.eventId}, error=${err.message}`,
      );
      return 'nack';
    }
  }
}
