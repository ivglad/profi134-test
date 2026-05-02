import { TelegramNotifierEnv } from '../src/config/env';
import { NotificationEnvelope } from '../src/common/notification-envelope';
import { RabbitPublisherService } from '../src/rmq/rabbit-publisher.service';

describe('Notifier RabbitPublisherService', () => {
  function createEnv(overrides: Partial<TelegramNotifierEnv> = {}): TelegramNotifierEnv {
    return {
      port: 3003,
      rabbitUrl: 'amqp://guest:guest@localhost:5672/%2F',
      notificationsExchange: 'notifications.exchange',
      notificationsRoutingKey: 'notifications.send',
      notificationsQueue: 'notifications.queue',
      notificationsDlxExchange: 'notifications.dlx',
      notificationsDlqRoutingKey: 'notifications.failed',
      notificationsDlqQueue: 'notifications.dlq',
      prefetchCount: 10,
      consumeMaxRetries: 3,
      retryDelayMs: 250,
      publishMaxRetries: 3,
      telegramBotToken: 'token',
      telegramDefaultChatId: '1',
      telegramApiBaseUrl: 'https://api.telegram.org',
      ...overrides,
    };
  }

  function createNotification(): NotificationEnvelope {
    return {
      eventId: 'evt-1',
      sourceType: 'order.created',
      message: 'Order created',
      payload: { orderId: 'A-100' },
      retryCount: 0,
    };
  }

  it('retries publish using configured retry delay', async () => {
    const service = new RabbitPublisherService(
      createEnv({
        publishMaxRetries: 2,
        retryDelayMs: 120,
      }),
    );
    const publish = jest
      .fn<Promise<boolean>, [string, string, Buffer, Record<string, unknown>]>()
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValue(true);
    const sleep = jest.fn<Promise<void>, [number]>().mockResolvedValue(undefined);

    Reflect.set(service, 'channel', { publish });
    Reflect.set(service, 'sleep', sleep);

    await expect(service.publishRetry(createNotification(), 1)).resolves.toBeUndefined();
    expect(publish).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(120);
  });

  it('attempts publish at least once when publishMaxRetries is zero', async () => {
    const service = new RabbitPublisherService(
      createEnv({
        publishMaxRetries: 0,
      }),
    );
    const publish = jest
      .fn<Promise<boolean>, [string, string, Buffer, Record<string, unknown>]>()
      .mockRejectedValue(new Error('down'));

    Reflect.set(service, 'channel', { publish });

    await expect(service.publishRetry(createNotification(), 1)).rejects.toThrow('down');
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
