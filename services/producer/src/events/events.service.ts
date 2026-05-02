import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { EventEnvelope } from '../common/event-envelope';
import { RabbitPublisherService } from '../rmq/rabbitmq.publisher.service';
import { PublishEventDto } from './dto/publish-event.dto';

@Injectable()
export class EventsService {
  constructor(private readonly publisher: RabbitPublisherService) {}

  async publish(dto: PublishEventDto): Promise<{ eventId: string }> {
    const event: EventEnvelope = {
      eventId: uuidv4(),
      type: dto.type,
      source: 'producer',
      occurredAt: new Date().toISOString(),
      retryCount: 0,
      payload: dto.payload,
      meta: dto.chatId
        ? {
            chatId: dto.chatId,
          }
        : undefined,
    };

    await this.publisher.publish(event);

    return {
      eventId: event.eventId,
    };
  }
}
