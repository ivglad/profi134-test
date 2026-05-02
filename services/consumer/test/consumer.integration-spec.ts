import { EventProcessingUseCase } from '../src/processing/event-processing.use-case';
import { ConsumerService } from '../src/processing/consumer.service';
import { ConsumerEnv } from '../src/config/env';
import { RabbitPublisherService } from '../src/rmq/rabbit-publisher.service';

describe('EventProcessingUseCase retry policy', () => {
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
      retryDelayMs: 100,
      publishMaxRetries: 3,
      ...overrides,
    };
  }

  it('requeues with incremented retry counter while under retry limit', async () => {
    const service: ConsumerService = {
      buildNotification: jest.fn().mockImplementation(() => {
        throw new Error('boom');
      }),
    };

    const publishRetryEvent = jest.fn().mockResolvedValue(undefined);
    const publisher: Pick<
      RabbitPublisherService,
      'publishNotification' | 'publishRetryEvent'
    > = {
      publishNotification: jest.fn(),
      publishRetryEvent,
    };

    const useCase = new EventProcessingUseCase(
      service,
      publisher as RabbitPublisherService,
      createEnv({
        consumeMaxRetries: 2,
      }),
    );

    const decision = await useCase.process(
      {
        eventId: 'id-1',
        type: 't',
        source: 'producer',
        occurredAt: new Date().toISOString(),
        retryCount: 0,
        payload: {},
      },
    );

    expect(decision).toBe('ack');
    expect(publishRetryEvent).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: 'id-1' }),
      1,
    );
  });

  it('nacks without requeue after retry exhaustion', async () => {
    const service: ConsumerService = {
      buildNotification: jest.fn().mockImplementation(() => {
        throw new Error('boom');
      }),
    };

    const publishRetryEvent = jest.fn();
    const publisher: Pick<
      RabbitPublisherService,
      'publishNotification' | 'publishRetryEvent'
    > = {
      publishNotification: jest.fn(),
      publishRetryEvent,
    };

    const useCase = new EventProcessingUseCase(
      service,
      publisher as RabbitPublisherService,
      createEnv({
        consumeMaxRetries: 0,
      }),
    );

    const decision = await useCase.process(
      {
        eventId: 'id-2',
        type: 't',
        source: 'producer',
        occurredAt: new Date().toISOString(),
        retryCount: 0,
        payload: {},
      },
    );

    expect(decision).toBe('nack');
    expect(publishRetryEvent).not.toHaveBeenCalled();
  });
});
