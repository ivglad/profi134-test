import { ConsumerService } from '../src/processing/consumer.service';

describe('ConsumerService', () => {
  it('builds notification payload', () => {
    const service = new ConsumerService();

    const result = service.buildNotification({
      eventId: 'id-1',
      type: 'order.created',
      source: 'producer',
      occurredAt: new Date().toISOString(),
      retryCount: 0,
      payload: { orderId: 'A-1' },
      meta: {
        chatId: '123',
      },
    });

    expect(result.eventId).toBe('id-1');
    expect(result.chatId).toBe('123');
    expect(result.sourceType).toBe('order.created');
  });

  it('keeps payload fields as-is', () => {
    const service = new ConsumerService();

    const result = service.buildNotification({
      eventId: 'id-1',
      type: 'order.created',
      source: 'producer',
      occurredAt: new Date().toISOString(),
      retryCount: 0,
      payload: { forceFailure: true },
    });

    expect(result.payload).toEqual({ forceFailure: true });
  });
});
