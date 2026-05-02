import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { Channel, ConsumeMessage } from 'amqplib';
import { plainToInstance } from 'class-transformer';
import { ValidationError, validateSync } from 'class-validator';
import { NotificationEnvelope } from '../common/notification-envelope';
import { ConsumeNotificationDto } from '../dto/consume-notification.dto';
import { NotificationProcessingUseCase } from './notification-processing.use-case';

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
export class NotifierController {
  private readonly logger = new Logger(NotifierController.name);

  constructor(private readonly useCase: NotificationProcessingUseCase) {}

  @EventPattern('notifications.send')
  async handleNotification(
    @Payload() payload: unknown,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef() as Channel;
    const message = context.getMessage() as ConsumeMessage;
    const notificationDto = plainToInstance(ConsumeNotificationDto, payload);
    const validationErrors = validateSync(notificationDto, RMQ_VALIDATION_OPTIONS);

    if (validationErrors.length > 0) {
      const messages = collectValidationMessages(validationErrors);
      this.logger.warn(
        `Получено некорректное уведомление из очереди. Ошибки валидации: ${messages.join('; ')}`,
      );
      channel.nack(message, false, false);
      return;
    }

    const retryCount = this.extractRetryCount(
      message.properties.headers,
      notificationDto.retryCount ?? 0,
    );
    const notification: NotificationEnvelope = {
      ...notificationDto,
      retryCount,
    };

    const decision = await this.useCase.process(notification);
    if (decision === 'ack') {
      channel.ack(message);
      return;
    }

    if (decision === 'nack') {
      channel.nack(message, false, false);
    }
  }

  private extractRetryCount(headers: unknown, fallback: number): number {
    if (typeof headers === 'object' && headers !== null) {
      const typedHeaders = headers as Record<string, unknown>;
      const headerValue = typedHeaders['x-retry-count'];

      if (typeof headerValue === 'number' && Number.isFinite(headerValue)) {
        return headerValue;
      }

      if (typeof headerValue === 'string') {
        const parsed = Number(headerValue);
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
    }

    return Number.isFinite(fallback) ? fallback : 0;
  }
}
