import { RmqContext } from '@nestjs/microservices';
import { Channel, ConsumeMessage } from 'amqplib';
import { ConsumerController } from '../src/processing/consumer.controller';
import { EventProcessingUseCase, ProcessingDecision } from '../src/processing/event-processing.use-case';

interface ContextFixtures {
  channel: Channel;
  ack: jest.Mock;
  nack: jest.Mock;
  message: ConsumeMessage;
  context: RmqContext;
}

function createContext(headers: Record<string, unknown> = {}): ContextFixtures {
  const ack = jest.fn();
  const nack = jest.fn();
  const channel = {
    ack,
    nack,
  } as unknown as Channel;

  const message = {
    properties: {
      headers,
    },
  } as ConsumeMessage;

  const context = {
    getChannelRef: () => channel,
    getMessage: () => message,
  } as unknown as RmqContext;

  return { channel, ack, nack, message, context };
}

describe('ConsumerController', () => {
  const validEventPayload = {
    eventId: '19a2f3c5-0d71-4fd2-ae8f-7fca2a04f2c6',
    type: 'order.created',
    source: 'producer',
    occurredAt: '2026-05-02T08:10:00.000Z',
    retryCount: 0,
    payload: { orderId: 'A-1' },
    meta: { chatId: '123456' },
  };

  function createController(decision: ProcessingDecision = 'ack'): {
    controller: ConsumerController;
    useCase: Pick<EventProcessingUseCase, 'process'>;
  } {
    const useCase: Pick<EventProcessingUseCase, 'process'> = {
      process: jest.fn().mockResolvedValue(decision),
    };

    return {
      controller: new ConsumerController(useCase as EventProcessingUseCase),
      useCase,
    };
  }

  it('nacks invalid RMQ payload and does not call use case', async () => {
    const { controller, useCase } = createController();
    const { ack, nack, context, message } = createContext();

    await controller.handleEvent(
      {
        eventId: 'broken',
        payload: {},
      },
      context,
    );

    expect(useCase.process).not.toHaveBeenCalled();
    expect(nack).toHaveBeenCalledWith(message, false, false);
    expect(ack).not.toHaveBeenCalled();
  });

  it('uses header retry count for valid payload', async () => {
    const { controller, useCase } = createController('ack');
    const { ack, nack, context, message } = createContext({
      'x-retry-count': '3',
    });

    await controller.handleEvent(validEventPayload, context);

    expect(useCase.process).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: validEventPayload.eventId,
        retryCount: 3,
      }),
    );
    expect(ack).toHaveBeenCalledWith(message);
    expect(nack).not.toHaveBeenCalled();
  });

  it('nacks message when use case asks for nack', async () => {
    const { controller } = createController('nack');
    const { ack, nack, context, message } = createContext();

    await controller.handleEvent(validEventPayload, context);

    expect(nack).toHaveBeenCalledWith(message, false, false);
    expect(ack).not.toHaveBeenCalled();
  });
});
