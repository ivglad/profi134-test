import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';
import { EventEnvelope } from '../common/event-envelope';
import { ProducerEnv } from '../config/env';

@Injectable()
export class RabbitPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitPublisherService.name);
  private connection?: amqp.AmqpConnectionManager;
  private channel?: amqp.ChannelWrapper;

  constructor(private readonly env: ProducerEnv) {}

  async onModuleInit(): Promise<void> {
    this.connection = amqp.connect([this.env.rabbitUrl]);
    this.channel = this.connection.createChannel({
      name: 'producer-publisher',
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
        await channel.bindQueue(
          this.env.eventsQueue,
          this.env.eventsExchange,
          this.env.eventsRoutingKey,
        );
        await channel.bindQueue(
          this.env.eventsDlqQueue,
          this.env.eventsDlxExchange,
          this.env.eventsDlqRoutingKey,
        );
      },
    });

    this.connection.on('connect', () => {
      this.logger.log('Connected to RabbitMQ');
    });

    this.connection.on('disconnect', ({ err }) => {
      if (err) {
        this.logger.error(`Disconnected from RabbitMQ: ${err.message}`);
      }
    });
  }

  async publish(event: EventEnvelope): Promise<void> {
    const packet = {
      pattern: this.env.eventsRoutingKey,
      data: event,
    };
    const payload = Buffer.from(JSON.stringify(packet));
    const maxAttempts = Math.max(1, this.env.publishMaxRetries);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.getChannel().publish(this.env.eventsExchange, this.env.eventsRoutingKey, payload, {
          deliveryMode: 2,
          contentType: 'application/json',
          messageId: event.eventId,
          headers: {
            'x-event-id': event.eventId,
            'x-retry-count': event.retryCount,
          },
        });

        if (attempt > 1) {
          this.logger.log(`Publish succeeded after retry (attempt=${attempt})`);
        }

        return;
      } catch (error) {
        const err = error as Error;
        const canRetry = attempt < maxAttempts;
        this.logger.warn(`Publish failed (attempt=${attempt}/${maxAttempts}): ${err.message}`);

        if (!canRetry) {
          throw err;
        }

        await this.sleep(this.env.publishRetryDelayMs * attempt);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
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
