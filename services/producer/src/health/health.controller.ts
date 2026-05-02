import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Проверка доступности producer' })
  getHealth(): { status: 'доступен'; service: 'producer' } {
    return {
      status: 'доступен',
      service: 'producer',
    };
  }
}
