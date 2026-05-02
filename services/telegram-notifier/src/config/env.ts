import { Logger } from '@nestjs/common';

export interface TelegramNotifierEnv {
  port: number;
  rabbitUrl: string;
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
  telegramBotToken: string;
  telegramDefaultChatId?: string;
  telegramApiBaseUrl: string;
}

const logger = new Logger('TelegramNotifierEnv');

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

export function loadNotifierEnv(): TelegramNotifierEnv {
  return {
    port: asNumber(process.env.PORT, 3003, 'PORT'),
    rabbitUrl: buildRabbitUrl(),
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
    prefetchCount: asNumber(process.env.NOTIFIER_PREFETCH, 10, 'NOTIFIER_PREFETCH'),
    consumeMaxRetries: asNumber(process.env.NOTIFIER_MAX_RETRIES, 3, 'NOTIFIER_MAX_RETRIES'),
    retryDelayMs: asNumber(process.env.NOTIFIER_RETRY_DELAY_MS, 1000, 'NOTIFIER_RETRY_DELAY_MS'),
    publishMaxRetries: asNumber(
      process.env.NOTIFIER_PUBLISH_MAX_RETRIES,
      3,
      'NOTIFIER_PUBLISH_MAX_RETRIES',
    ),
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
    telegramDefaultChatId: process.env.TELEGRAM_DEFAULT_CHAT_ID,
    telegramApiBaseUrl: process.env.TELEGRAM_API_BASE_URL ?? 'https://api.telegram.org',
  };
}
