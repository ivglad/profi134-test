import { EventEnvelope } from '../src/common/event-envelope';
import { ProducerEnv } from '../src/config/env';
import { RabbitPublisherService } from '../src/rmq/rabbitmq.publisher.service';

describe('RabbitPublisherService', () => {
  function createEnv(overrides: Partial<ProducerEnv> = {}): ProducerEnv {
    return {
      port: 3001,
      rabbitUrl: 'amqp://guest:guest@localhost:5672/%2F',
      eventsExchange: 'events.exchange',
      eventsRoutingKey: 'events.created',
      eventsQueue: 'events.queue',
      eventsDlxExchange: 'events.dlx',
      eventsDlqRoutingKey: 'events.failed',
      eventsDlqQueue: 'events.dlq',
      publishMaxRetries: 3,
      publishRetryDelayMs: 0,
      ...overrides,
    };
  }

  function createEvent(): EventEnvelope {
    return {
      eventId: 'evt-1',
      type: 'order.created',
      source: 'producer',
      occurredAt: new Date().toISOString(),
      retryCount: 0,
      payload: { orderId: 'A-100' },
    };
  }

  it('retries publish and succeeds on next attempt', async () => {
    const service = new RabbitPublisherService(createEnv());
    const publish = jest
      .fn<Promise<boolean>, [string, string, Buffer, Record<string, unknown>]>()
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValue(true);

    Reflect.set(service, 'channel', {
      publish,
    });

    await expect(service.publish(createEvent())).resolves.toBeUndefined();
    expect(publish).toHaveBeenCalledTimes(2);
  });

  it('throws when retries are exhausted', async () => {
    const service = new RabbitPublisherService(createEnv());
    const publish = jest
      .fn<Promise<boolean>, [string, string, Buffer, Record<string, unknown>]>()
      .mockRejectedValue(new Error('down'));

    Reflect.set(service, 'channel', {
      publish,
    });

    await expect(service.publish(createEvent())).rejects.toThrow('down');
    expect(publish).toHaveBeenCalledTimes(3);
  });

  it('attempts publish at least once when publishMaxRetries is misconfigured to zero', async () => {
    const service = new RabbitPublisherService(createEnv({ publishMaxRetries: 0 }));
    const publish = jest
      .fn<Promise<boolean>, [string, string, Buffer, Record<string, unknown>]>()
      .mockRejectedValue(new Error('down'));

    Reflect.set(service, 'channel', {
      publish,
    });

    await expect(service.publish(createEvent())).rejects.toThrow('down');
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
