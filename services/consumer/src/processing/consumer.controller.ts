import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { Channel, ConsumeMessage } from 'amqplib';
import { plainToInstance } from 'class-transformer';
import { ValidationError, validateSync } from 'class-validator';
import { EventEnvelope } from '../common/event-envelope';
import { ConsumeEventDto } from '../dto/consume-event.dto';
import { EventProcessingUseCase } from './event-processing.use-case';

const RMQ_VALIDATION_OPTIONS = {
  whitelist: true,
  forbidNonWhitelisted: true,
  forbidUnknownValues: true,
} as const;

function collectValidationMessages(errors: ValidationError[]): string[] {
  const messages: string[] = [];

  for (const error of errors) {
    if (error.constraints) {
      messages.push(...Object.values(error.constraints));
    }

    if (error.children?.length) {
      messages.push(...collectValidationMessages(error.children));
    }
  }

  return messages;
}

@Controller()
export class ConsumerController {
  private readonly logger = new Logger(ConsumerController.name);

  constructor(private readonly useCase: EventProcessingUseCase) {}

  @EventPattern('events.created')
  async handleEvent(@Payload() payload: unknown, @Ctx() context: RmqContext): Promise<void> {
    const channel = context.getChannelRef() as Channel;
    const message = context.getMessage() as ConsumeMessage;
    const eventDto = plainToInstance(ConsumeEventDto, payload);
    const errors = validateSync(eventDto, RMQ_VALIDATION_OPTIONS);

    if (errors.length > 0) {
      const messages = collectValidationMessages(errors);
      this.logger.warn(
        `Получено некорректное событие из очереди. Ошибки валидации: ${messages.join('; ')}`,
      );
      channel.nack(message, false, false);
      return;
    }

    const currentRetryCount = this.extractRetryCount(
      message.properties.headers,
      eventDto.retryCount,
    );

    const event: EventEnvelope = {
      ...eventDto,
      retryCount: currentRetryCount,
    };

    const decision = await this.useCase.process(event);
    if (decision === 'ack') {
      channel.ack(message);
      return;
    }

    if (decision === 'nack') {
      channel.nack(message, false, false);
    }
  }

  private extractRetryCount(headers: unknown, payloadRetryCount: number): number {
    if (typeof headers === 'object' && headers !== null) {
      const typedHeaders = headers as Record<string, unknown>;
      const value = typedHeaders['x-retry-count'];

      if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
      }

      if (typeof value === 'string') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
    }

    return Number.isFinite(payloadRetryCount) ? payloadRetryCount : 0;
  }
}
