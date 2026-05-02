import { IsInt, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class ConsumeNotificationDto {
  @IsUUID('4', { message: 'Поле eventId должно быть UUID v4' })
  eventId!: string;

  @IsString({ message: 'Поле sourceType должно быть строкой' })
  @IsNotEmpty({ message: 'Поле sourceType не должно быть пустым' })
  sourceType!: string;

  @IsString({ message: 'Поле message должно быть строкой' })
  @IsNotEmpty({ message: 'Поле message не должно быть пустым' })
  message!: string;

  @IsOptional()
  @IsString({ message: 'Поле chatId должно быть строкой' })
  chatId?: string;

  @IsObject({ message: 'Поле payload должно быть объектом' })
  payload!: Record<string, unknown>;

  @IsOptional()
  @IsInt({ message: 'Поле retryCount должно быть целым числом' })
  @Min(0, { message: 'Поле retryCount не может быть отрицательным' })
  retryCount?: number;
}
