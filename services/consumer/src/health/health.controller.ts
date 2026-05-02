import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Проверка доступности consumer' })
  getHealth(): { status: 'доступен'; service: 'consumer' } {
    return {
      status: 'доступен',
      service: 'consumer',
    };
  }
}
