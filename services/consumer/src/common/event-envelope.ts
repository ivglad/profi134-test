export interface EventEnvelope {
  eventId: string;
  type: string;
  source: string;
  occurredAt: string;
  retryCount: number;
  payload: Record<string, unknown>;
  meta?: {
    chatId?: string;
  };
}
