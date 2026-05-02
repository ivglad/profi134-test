import axios, { AxiosInstance } from 'axios';
import { TelegramNotifierEnv } from '../src/config/env';
import { TelegramAdapter } from '../src/notifier/telegram.adapter';

jest.mock('axios');

describe('TelegramAdapter', () => {
  const mockedAxios = axios as jest.Mocked<typeof axios>;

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

  beforeEach(() => {
    mockedAxios.create.mockReset();
  });

  it('throws when token is missing', async () => {
    const adapter = new TelegramAdapter(createEnv({
      telegramBotToken: '',
    }));

    await expect(
      adapter.send({
        eventId: '1',
        sourceType: 'event',
        message: 'hello',
        payload: {},
      }),
    ).rejects.toThrow('Переменная TELEGRAM_BOT_TOKEN не настроена');
  });

  it('maps telegram api error', async () => {
    const post = jest.fn().mockResolvedValue({
      data: {
        ok: false,
        error_code: 400,
        description: 'chat not found',
      },
    });

    mockedAxios.create.mockReturnValue({ post } as unknown as AxiosInstance);

    const adapter = new TelegramAdapter(createEnv({
      telegramBotToken: 'token',
    }));

    await expect(
      adapter.send({
        eventId: '1',
        sourceType: 'event',
        message: 'hello',
        payload: {},
      }),
    ).rejects.toThrow('Ошибка Telegram API 400');
  });

  it('sends message when payload is valid', async () => {
    const post = jest.fn().mockResolvedValue({
      data: {
        ok: true,
        result: {},
      },
    });

    mockedAxios.create.mockReturnValue({ post } as unknown as AxiosInstance);

    const adapter = new TelegramAdapter(createEnv({
      telegramBotToken: 'token',
    }));

    await expect(
      adapter.send({
        eventId: '1',
        sourceType: 'event',
        message: 'hello',
        payload: {},
      }),
    ).resolves.toBeUndefined();

    expect(post).toHaveBeenCalledTimes(1);
  });

  it('escapes html-sensitive symbols before sending to telegram', async () => {
    const post = jest.fn().mockResolvedValue({
      data: {
        ok: true,
        result: {},
      },
    });

    mockedAxios.create.mockReturnValue({ post } as unknown as AxiosInstance);

    const adapter = new TelegramAdapter(createEnv({
      telegramBotToken: 'token',
    }));

    await expect(
      adapter.send({
        eventId: '19a2f3c5-0d71-4fd2-ae8f-7fca2a04f2c6',
        sourceType: 'event',
        message: `<b>&"'</b>`,
        payload: {},
      }),
    ).resolves.toBeUndefined();

    expect(post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        text: '&lt;b&gt;&amp;&quot;&#39;&lt;/b&gt;',
      }),
    );
  });
});
