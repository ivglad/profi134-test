import { Logger } from '@nestjs/common';

export interface ProducerEnv {
  port: number;
  rabbitUrl: string;
  eventsExchange: string;
  eventsRoutingKey: string;
  eventsQueue: string;
  eventsDlxExchange: string;
  eventsDlqRoutingKey: string;
  eventsDlqQueue: string;
  publishMaxRetries: number;
  publishRetryDelayMs: number;
}

const logger = new Logger('ProducerEnv');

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
  const encodedVhost = encodeURIComponent(vhost);

  return `amqp://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${encodedVhost}`;
}

export function loadProducerEnv(): ProducerEnv {
  return {
    port: asNumber(process.env.PORT, 3001, 'PORT'),
    rabbitUrl: buildRabbitUrl(),
    eventsExchange: process.env.RMQ_EVENTS_EXCHANGE ?? 'profi.events',
    eventsRoutingKey: process.env.RMQ_EVENTS_ROUTING_KEY ?? 'events.created',
    eventsQueue: process.env.RMQ_EVENTS_QUEUE ?? 'profi.events.queue',
    eventsDlxExchange: process.env.RMQ_EVENTS_DLX_EXCHANGE ?? 'profi.events.dlx',
    eventsDlqRoutingKey: process.env.RMQ_EVENTS_DLQ_ROUTING_KEY ?? 'events.failed',
    eventsDlqQueue: process.env.RMQ_EVENTS_DLQ_QUEUE ?? 'profi.events.dlq',
    publishMaxRetries: asNumber(process.env.PRODUCER_MAX_RETRIES, 3, 'PRODUCER_MAX_RETRIES'),
    publishRetryDelayMs: asNumber(
      process.env.PRODUCER_RETRY_DELAY_MS,
      500,
      'PRODUCER_RETRY_DELAY_MS',
    ),
  };
}
