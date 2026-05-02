import { Inject, Injectable } from '@nestjs/common';
import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { NotificationEnvelope } from '../common/notification-envelope';
import { TelegramNotifierEnv } from '../config/env';

interface TelegramApiResponse {
  ok: boolean;
  description?: string;
  error_code?: number;
  result?: unknown;
}

@Injectable()
export class TelegramAdapter {
  private readonly httpClient: AxiosInstance;

  constructor(@Inject('NOTIFIER_ENV') private readonly env: TelegramNotifierEnv) {
    this.httpClient = axios.create({
      timeout: 10_000,
    });
  }

  async send(notification: NotificationEnvelope): Promise<void> {
    if (!this.env.telegramBotToken || this.env.telegramBotToken === 'replace_me') {
      throw new Error('Переменная TELEGRAM_BOT_TOKEN не настроена');
    }

    const chatId = notification.chatId ?? this.env.telegramDefaultChatId;
    if (!chatId || chatId === 'replace_me') {
      throw new Error('Целевой chatId не настроен');
    }

    const url = `${this.env.telegramApiBaseUrl}/bot${this.env.telegramBotToken}/sendMessage`;
    const sanitizedText = this.escapeHtml(notification.message);

    const response = await this.httpClient.post<
      { chat_id: string; text: string; parse_mode: 'HTML' },
      AxiosResponse<TelegramApiResponse>
    >(url, {
      chat_id: chatId,
      text: sanitizedText,
      parse_mode: 'HTML',
    });

    if (!response.data.ok) {
      const description = response.data.description ?? 'Неизвестная ошибка Telegram API';
      const code = response.data.error_code ?? 500;
      throw new Error(`Ошибка Telegram API ${code}: ${description}`);
    }
  }

  private escapeHtml(raw: string): string {
    return raw
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}
