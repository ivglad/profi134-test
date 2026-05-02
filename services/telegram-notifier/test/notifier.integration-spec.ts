import { NotificationProcessingUseCase } from '../src/notifier/notification-processing.use-case';
import { TelegramNotifierEnv } from '../src/config/env';
import { TelegramAdapter } from '../src/notifier/telegram.adapter';
import { RabbitPublisherService } from '../src/rmq/rabbit-publisher.service';

describe('NotificationProcessingUseCase retry policy', () => {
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
      retryDelayMs: 100,
      publishMaxRetries: 3,
      telegramBotToken: 'token',
      telegramDefaultChatId: '1',
      telegramApiBaseUrl: 'https://api.telegram.org',
      ...overrides,
    };
  }

  it('republishes while retries are available', async () => {
    const telegramAdapter = new TelegramAdapter(createEnv());
    jest.spyOn(telegramAdapter, 'send').mockRejectedValue(new Error('boom'));

    const publishRetry = jest.fn().mockResolvedValue(undefined);
    const publisher: Pick<RabbitPublisherService, 'publishRetry'> = {
      publishRetry,
    };

    const useCase = new NotificationProcessingUseCase(
      telegramAdapter,
      publisher as RabbitPublisherService,
      createEnv({
        consumeMaxRetries: 2,
      }),
    );

    const decision = await useCase.process(
      {
        eventId: '1',
        sourceType: 'order.created',
        message: 'test',
        payload: {},
      },
    );

    expect(decision).toBe('ack');
    expect(publishRetry).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: '1' }),
      1,
    );
  });

  it('nacks to dlq after retry exhaustion', async () => {
    const telegramAdapter = new TelegramAdapter(createEnv());
    jest.spyOn(telegramAdapter, 'send').mockRejectedValue(new Error('boom'));

    const publishRetry = jest.fn();
    const publisher: Pick<RabbitPublisherService, 'publishRetry'> = {
      publishRetry,
    };

    const useCase = new NotificationProcessingUseCase(
      telegramAdapter,
      publisher as RabbitPublisherService,
      createEnv({
        consumeMaxRetries: 0,
      }),
    );

    const decision = await useCase.process(
      {
        eventId: '1',
        sourceType: 'order.created',
        message: 'test',
        payload: {},
      },
    );

    expect(decision).toBe('nack');
    expect(publishRetry).not.toHaveBeenCalled();
  });
});
