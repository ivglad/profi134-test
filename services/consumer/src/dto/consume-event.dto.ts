import { Type } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

class ConsumeEventMetaDto {
  @IsOptional()
  @IsString({ message: 'Поле meta.chatId должно быть строкой' })
  chatId?: string;
}

export class ConsumeEventDto {
  @IsUUID('4', { message: 'Поле eventId должно быть UUID v4' })
  eventId!: string;

  @IsString({ message: 'Поле type должно быть строкой' })
  @IsNotEmpty({ message: 'Поле type не должно быть пустым' })
  type!: string;

  @IsString({ message: 'Поле source должно быть строкой' })
  @IsNotEmpty({ message: 'Поле source не должно быть пустым' })
  source!: string;

  @IsISO8601({}, { message: 'Поле occurredAt должно быть датой в формате ISO 8601' })
  occurredAt!: string;

  @IsInt({ message: 'Поле retryCount должно быть целым числом' })
  @Min(0, { message: 'Поле retryCount не может быть отрицательным' })
  retryCount!: number;

  @IsObject({ message: 'Поле payload должно быть объектом' })
  payload!: Record<string, unknown>;

  @IsOptional()
  @ValidateNested()
  @Type(() => ConsumeEventMetaDto)
  meta?: ConsumeEventMetaDto;
}
