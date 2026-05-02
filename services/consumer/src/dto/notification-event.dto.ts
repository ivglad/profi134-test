import { ApiProperty } from '@nestjs/swagger';

export class NotificationEventDto {
  @ApiProperty({ example: 'f84f4bcf-57d4-4b37-9bc2-15ebf4f73b50' })
  eventId!: string;

  @ApiProperty({ example: 'order.created' })
  sourceType!: string;

  @ApiProperty({ example: 'Получено новое событие order.created' })
  message!: string;

  @ApiProperty({ example: '123456789', required: false, nullable: true })
  chatId?: string;

  @ApiProperty({ example: { orderId: 'A-100' } })
  payload!: Record<string, unknown>;
}
