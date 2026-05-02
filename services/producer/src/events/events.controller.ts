import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PublishEventDto } from './dto/publish-event.dto';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Publish event to RabbitMQ' })
  @ApiResponse({ status: 202, description: 'Event accepted for delivery' })
  async publish(@Body() dto: PublishEventDto): Promise<{ eventId: string }> {
    return this.eventsService.publish(dto);
  }
}
