import { ConsumerEnv } from '../src/config/env';
import { NotificationEventDto } from '../src/dto/notification-event.dto';
import { RabbitPublisherService } from '../src/rmq/rabbit-publisher.service';

describe('Consumer RabbitPublisherService', () => {
  function createEnv(overrides: Partial<ConsumerEnv> = {}): ConsumerEnv {
    return {
      port: 3002,
      rabbitUrl: 'amqp://guest:guest@localhost:5672/%2F',
      eventsExchange: 'events.exchange',
      eventsRoutingKey: 'events.created',
      eventsQueue: 'events.queue',
      eventsDlxExchange: 'events.dlx',
      eventsDlqRoutingKey: 'events.failed',
      eventsDlqQueue: 'events.dlq',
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
      ...overrides,
    };
  }

  function createNotification(): NotificationEventDto {
    return {
      eventId: 'evt-1',
      sourceType: 'order.created',
      message: 'Order created',
      payload: { orderId: 'A-100' },
    };
  }

  it('retries publish using configured retry delay', async () => {
    const service = new RabbitPublisherService(
      createEnv({
        publishMaxRetries: 2,
        retryDelayMs: 100,
      }),
    );
    const publish = jest
      .fn<Promise<boolean>, [string, string, Buffer, Record<string, unknown>]>()
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValue(true);
    const sleep = jest.fn<Promise<void>, [number]>().mockResolvedValue(undefined);

    Reflect.set(service, 'channel', { publish });
    Reflect.set(service, 'sleep', sleep);

    await expect(service.publishNotification(createNotification())).resolves.toBeUndefined();
    expect(publish).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(100);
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

    await expect(service.publishNotification(createNotification())).rejects.toThrow('down');
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
