import { RmqContext } from '@nestjs/microservices';
import { Channel, ConsumeMessage } from 'amqplib';
import { NotificationProcessingUseCase, NotifierDecision } from '../src/notifier/notification-processing.use-case';
import { NotifierController } from '../src/notifier/notifier.controller';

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

describe('NotifierController', () => {
  const validNotification = {
    eventId: '19a2f3c5-0d71-4fd2-ae8f-7fca2a04f2c6',
    sourceType: 'order.created',
    message: 'Заказ создан',
    payload: { orderId: 'A-1' },
    retryCount: 0,
  };

  function createController(decision: NotifierDecision = 'ack'): {
    controller: NotifierController;
    useCase: Pick<NotificationProcessingUseCase, 'process'>;
  } {
    const useCase: Pick<NotificationProcessingUseCase, 'process'> = {
      process: jest.fn().mockResolvedValue(decision),
    };

    return {
      controller: new NotifierController(useCase as NotificationProcessingUseCase),
      useCase,
    };
  }

  it('nacks invalid notification payload and does not call use case', async () => {
    const { controller, useCase } = createController();
    const { ack, nack, context, message } = createContext();

    await controller.handleNotification(
      {
        sourceType: 'order.created',
      },
      context,
    );

    expect(useCase.process).not.toHaveBeenCalled();
    expect(nack).toHaveBeenCalledWith(message, false, false);
    expect(ack).not.toHaveBeenCalled();
  });

  it('uses x-retry-count header when present', async () => {
    const { controller, useCase } = createController('ack');
    const { ack, nack, context, message } = createContext({
      'x-retry-count': 2,
    });

    await controller.handleNotification(validNotification, context);

    expect(useCase.process).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: validNotification.eventId,
        retryCount: 2,
      }),
    );
    expect(ack).toHaveBeenCalledWith(message);
    expect(nack).not.toHaveBeenCalled();
  });

  it('nacks message when use case asks for nack', async () => {
    const { controller } = createController('nack');
    const { ack, nack, context, message } = createContext();

    await controller.handleNotification(validNotification, context);

    expect(nack).toHaveBeenCalledWith(message, false, false);
    expect(ack).not.toHaveBeenCalled();
  });
});
