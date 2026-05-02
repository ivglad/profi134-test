import { EventsService } from '../src/events/events.service';
import { RabbitPublisherService } from '../src/rmq/rabbitmq.publisher.service';

describe('EventsService', () => {
  it('creates eventId and publishes event envelope', async () => {
    const publish = jest.fn<Promise<void>, [unknown]>().mockResolvedValue(undefined);
    const publisher: Pick<RabbitPublisherService, 'publish'> = {
      publish,
    };

    const service = new EventsService(publisher as RabbitPublisherService);

    const result = await service.publish({
      type: 'order.created',
      payload: { orderId: '1' },
      chatId: '123',
    });

    expect(result.eventId).toBeDefined();
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'order.created',
        source: 'producer',
        retryCount: 0,
      }),
    );
  });
});
