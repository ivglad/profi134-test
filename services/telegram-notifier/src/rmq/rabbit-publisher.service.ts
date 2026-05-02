import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';
import { NotificationEnvelope } from '../common/notification-envelope';
import { TelegramNotifierEnv } from '../config/env';

@Injectable()
export class RabbitPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitPublisherService.name);
  private connection?: amqp.AmqpConnectionManager;
  private channel?: amqp.ChannelWrapper;

  constructor(private readonly env: TelegramNotifierEnv) {}

  async onModuleInit(): Promise<void> {
    this.connection = amqp.connect([this.env.rabbitUrl]);
    this.channel = this.connection.createChannel({
      name: 'notifier-publisher',
      setup: async (channel: ConfirmChannel) => {
        await channel.assertExchange(this.env.notificationsExchange, 'direct', { durable: true });
        await channel.assertExchange(this.env.notificationsDlxExchange, 'direct', { durable: true });
        await channel.assertQueue(this.env.notificationsQueue, {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': this.env.notificationsDlxExchange,
            'x-dead-letter-routing-key': this.env.notificationsDlqRoutingKey,
          },
        });
        await channel.assertQueue(this.env.notificationsDlqQueue, { durable: true });

        await channel.bindQueue(
          this.env.notificationsQueue,
          this.env.notificationsExchange,
          this.env.notificationsRoutingKey,
        );
        await channel.bindQueue(
          this.env.notificationsDlqQueue,
          this.env.notificationsDlxExchange,
          this.env.notificationsDlqRoutingKey,
        );
      },
    });

    this.connection.on('connect', () => this.logger.log('Connected to RabbitMQ'));
    this.connection.on('disconnect', ({ err }) => {
      if (err) {
        this.logger.error(`Disconnected from RabbitMQ: ${err.message}`);
      }
    });
  }

  async publishRetry(notification: NotificationEnvelope, retryCount: number): Promise<void> {
    const payload: NotificationEnvelope = {
      ...notification,
      retryCount,
    };

    await this.publishWithRetry(payload, retryCount);
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  private async publishWithRetry(payload: NotificationEnvelope, retryCount: number): Promise<void> {
    const packet = {
      pattern: this.env.notificationsRoutingKey,
      data: payload,
    };
    const body = Buffer.from(JSON.stringify(packet));
    const maxAttempts = Math.max(1, this.env.publishMaxRetries);
    const baseRetryDelayMs = Math.max(0, this.env.retryDelayMs);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.getChannel().publish(
          this.env.notificationsExchange,
          this.env.notificationsRoutingKey,
          body,
          {
            deliveryMode: 2,
            contentType: 'application/json',
            messageId: payload.eventId,
            headers: {
              'x-event-id': payload.eventId,
              'x-retry-count': retryCount,
            },
          },
        );

        return;
      } catch (error) {
        const err = error as Error;
        const canRetry = attempt < maxAttempts;
        this.logger.warn(
          `Retry publish failed (attempt=${attempt}/${maxAttempts}): ${err.message}`,
        );

        if (!canRetry) {
          throw err;
        }

        await this.sleep(baseRetryDelayMs * attempt);
      }
    }
  }

  private getChannel(): amqp.ChannelWrapper {
    if (!this.channel) {
      throw new Error('Канал RabbitMQ не инициализирован');
    }

    return this.channel;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }
}
