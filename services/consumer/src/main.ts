import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { createRussianValidationPipe, RussianHttpExceptionFilter } from './common/russian-http';
import { loadConsumerEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = loadConsumerEnv();
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(createRussianValidationPipe());
  app.useGlobalFilters(new RussianHttpExceptionFilter());

  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.RMQ,
      options: {
        urls: [env.rabbitUrl],
        queue: env.eventsQueue,
        queueOptions: {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': env.eventsDlxExchange,
            'x-dead-letter-routing-key': env.eventsDlqRoutingKey,
          },
        },
        noAck: false,
        prefetchCount: env.prefetchCount,
      },
    },
    { inheritAppConfig: true },
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Consumer API')
    .setDescription('Consumer service health and diagnostics')
    .setVersion('1.0.0')
    .build();
  const swaggerDoc = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDoc);

  await app.startAllMicroservices();
  await app.listen(env.port, '0.0.0.0');
}

void bootstrap();
