import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Проверка доступности telegram-notifier' })
  getHealth(): { status: 'доступен'; service: 'telegram-notifier' } {
    return {
      status: 'доступен',
      service: 'telegram-notifier',
    };
  }
}
