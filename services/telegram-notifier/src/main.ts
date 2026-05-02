import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { createRussianValidationPipe, RussianHttpExceptionFilter } from './common/russian-http';
import { loadNotifierEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = loadNotifierEnv();
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(createRussianValidationPipe());
  app.useGlobalFilters(new RussianHttpExceptionFilter());

  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [env.rabbitUrl],
        queue: env.notificationsQueue,
        queueOptions: {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': env.notificationsDlxExchange,
            'x-dead-letter-routing-key': env.notificationsDlqRoutingKey,
          },
        },
        noAck: false,
        prefetchCount: env.prefetchCount,
      },
    },
    { inheritAppConfig: true },
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Telegram Notifier API')
    .setDescription('Telegram notifier health and diagnostics')
    .setVersion('1.0.0')
    .build();
  const swaggerDoc = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDoc);

  await app.startAllMicroservices();
  await app.listen(env.port, '0.0.0.0');
}

void bootstrap();
