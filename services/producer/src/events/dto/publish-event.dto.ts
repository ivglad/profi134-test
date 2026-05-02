import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class PublishEventDto {
  @ApiProperty({ example: 'order.created' })
  @IsString({ message: 'Поле type должно быть строкой' })
  @IsNotEmpty({ message: 'Поле type не должно быть пустым' })
  @MaxLength(128, { message: 'Длина поля type должна быть не больше 128 символов' })
  type!: string;

  @ApiProperty({
    description: 'JSON-полезная нагрузка для передачи в consumer',
    example: {
      orderId: 'A-1000',
      amount: 1500,
      currency: 'RUB',
    },
  })
  @IsObject({ message: 'Поле payload должно быть объектом' })
  payload!: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Необязательный chat id для уведомления',
    example: '123456789',
  })
  @IsOptional()
  @IsString({ message: 'Поле chatId должно быть строкой' })
  chatId?: string;
}
