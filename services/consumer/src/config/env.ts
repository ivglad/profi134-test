import { Logger } from '@nestjs/common';

export interface ConsumerEnv {
  port: number;
  rabbitUrl: string;
  eventsExchange: string;
  eventsRoutingKey: string;
  eventsQueue: string;
  eventsDlxExchange: string;
  eventsDlqRoutingKey: string;
  eventsDlqQueue: string;
  notificationsExchange: string;
  notificationsRoutingKey: string;
  notificationsQueue: string;
  notificationsDlxExchange: string;
  notificationsDlqRoutingKey: string;
  notificationsDlqQueue: string;
  prefetchCount: number;
  consumeMaxRetries: number;
  retryDelayMs: number;
  publishMaxRetries: number;
}

const logger = new Logger('ConsumerEnv');

function asNumber(raw: string | undefined, fallback: number, key: string): number {
  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    logger.warn(`${key} is invalid (${raw}), fallback to ${fallback}`);
    return fallback;
  }

  return parsed;
}

function buildRabbitUrl(): string {
  if (process.env.RABBITMQ_URL) {
    return process.env.RABBITMQ_URL;
  }

  const username = process.env.RABBITMQ_DEFAULT_USER ?? 'guest';
  const password = process.env.RABBITMQ_DEFAULT_PASS ?? 'guest';
  const host = process.env.RABBITMQ_HOST ?? 'rabbitmq';
  const port = asNumber(process.env.RABBITMQ_PORT, 5672, 'RABBITMQ_PORT');
  const vhost = process.env.RABBITMQ_VHOST ?? '/';

  return `amqp://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(vhost)}`;
}

export function loadConsumerEnv(): ConsumerEnv {
  return {
    port: asNumber(process.env.PORT, 3002, 'PORT'),
    rabbitUrl: buildRabbitUrl(),
    eventsExchange: process.env.RMQ_EVENTS_EXCHANGE ?? 'profi.events',
    eventsRoutingKey: process.env.RMQ_EVENTS_ROUTING_KEY ?? 'events.created',
    eventsQueue: process.env.RMQ_EVENTS_QUEUE ?? 'profi.events.queue',
    eventsDlxExchange: process.env.RMQ_EVENTS_DLX_EXCHANGE ?? 'profi.events.dlx',
    eventsDlqRoutingKey: process.env.RMQ_EVENTS_DLQ_ROUTING_KEY ?? 'events.failed',
    eventsDlqQueue: process.env.RMQ_EVENTS_DLQ_QUEUE ?? 'profi.events.dlq',
    notificationsExchange: process.env.RMQ_NOTIFICATIONS_EXCHANGE ?? 'profi.notifications',
    notificationsRoutingKey:
      process.env.RMQ_NOTIFICATIONS_ROUTING_KEY ?? 'notifications.send',
    notificationsQueue: process.env.RMQ_NOTIFICATIONS_QUEUE ?? 'profi.notifications.queue',
    notificationsDlxExchange:
      process.env.RMQ_NOTIFICATIONS_DLX_EXCHANGE ?? 'profi.notifications.dlx',
    notificationsDlqRoutingKey:
      process.env.RMQ_NOTIFICATIONS_DLQ_ROUTING_KEY ?? 'notifications.failed',
    notificationsDlqQueue:
      process.env.RMQ_NOTIFICATIONS_DLQ_QUEUE ?? 'profi.notifications.dlq',
    prefetchCount: asNumber(process.env.CONSUMER_PREFETCH, 10, 'CONSUMER_PREFETCH'),
    consumeMaxRetries: asNumber(process.env.CONSUMER_MAX_RETRIES, 3, 'CONSUMER_MAX_RETRIES'),
    retryDelayMs: asNumber(process.env.CONSUMER_RETRY_DELAY_MS, 1000, 'CONSUMER_RETRY_DELAY_MS'),
    publishMaxRetries: asNumber(
      process.env.CONSUMER_PUBLISH_MAX_RETRIES,
      3,
      'CONSUMER_PUBLISH_MAX_RETRIES',
    ),
  };
}
