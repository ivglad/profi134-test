import { Injectable } from '@nestjs/common';
import { EventEnvelope } from '../common/event-envelope';
import { NotificationEventDto } from '../dto/notification-event.dto';

@Injectable()
export class ConsumerService {
  buildNotification(event: EventEnvelope): NotificationEventDto {
    return {
      eventId: event.eventId,
      sourceType: event.type,
      message: `Событие ${event.type} обработано сервисом consumer`,
      chatId: event.meta?.chatId,
      payload: event.payload,
    };
  }
}
