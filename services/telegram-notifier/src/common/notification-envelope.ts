export interface NotificationEnvelope {
  eventId: string;
  sourceType: string;
  message: string;
  chatId?: string;
  payload: Record<string, unknown>;
  retryCount?: number;
}
