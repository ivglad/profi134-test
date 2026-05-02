import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';
import { EventEnvelope } from '../common/event-envelope';
import { ConsumerEnv } from '../config/env';
import { NotificationEventDto } from '../dto/notification-event.dto';

@Injectable()
export class RabbitPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitPublisherService.name);
  private connection?: amqp.AmqpConnectionManager;
  private channel?: amqp.ChannelWrapper;

  constructor(private readonly env: ConsumerEnv) {}

  async onModuleInit(): Promise<void> {
    this.connection = amqp.connect([this.env.rabbitUrl]);

    this.channel = this.connection.createChannel({
      name: 'consumer-publisher',
      setup: async (channel: ConfirmChannel) => {
        await channel.assertExchange(this.env.eventsExchange, 'direct', { durable: true });
        await channel.assertExchange(this.env.eventsDlxExchange, 'direct', { durable: true });

        await channel.assertQueue(this.env.eventsQueue, {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': this.env.eventsDlxExchange,
            'x-dead-letter-routing-key': this.env.eventsDlqRoutingKey,
          },
        });

        await channel.assertQueue(this.env.eventsDlqQueue, { durable: true });
        await channel.bindQueue(this.env.eventsQueue, this.env.eventsExchange, this.env.eventsRoutingKey);
        await channel.bindQueue(
          this.env.eventsDlqQueue,
          this.env.eventsDlxExchange,
          this.env.eventsDlqRoutingKey,
        );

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

  async publishRetryEvent(event: EventEnvelope, retryCount: number): Promise<void> {
    const packet = {
      pattern: this.env.eventsRoutingKey,
      data: {
        ...event,
        retryCount,
      },
    };

    await this.publishWithRetry(
      this.env.eventsExchange,
      this.env.eventsRoutingKey,
      packet,
      {
        'x-event-id': event.eventId,
        'x-retry-count': retryCount,
      },
      event.eventId,
    );
  }

  async publishNotification(event: NotificationEventDto): Promise<void> {
    const packet = {
      pattern: this.env.notificationsRoutingKey,
      data: event,
    };

    await this.publishWithRetry(
      this.env.notificationsExchange,
      this.env.notificationsRoutingKey,
      packet,
      {
        'x-event-id': event.eventId,
      },
      event.eventId,
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  private async publishWithRetry(
    exchange: string,
    routingKey: string,
    payload: unknown,
    headers: Record<string, unknown>,
    messageId: string,
  ): Promise<void> {
    const messageBuffer = Buffer.from(JSON.stringify(payload));
    const maxAttempts = Math.max(1, this.env.publishMaxRetries);
    const baseRetryDelayMs = Math.max(0, this.env.retryDelayMs);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.getChannel().publish(exchange, routingKey, messageBuffer, {
          deliveryMode: 2,
          contentType: 'application/json',
          messageId,
          headers,
        });

        return;
      } catch (error) {
        const err = error as Error;
        const canRetry = attempt < maxAttempts;

        this.logger.warn(
          `Publish failed for ${exchange}:${routingKey} (attempt=${attempt}/${maxAttempts}): ${err.message}`,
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
