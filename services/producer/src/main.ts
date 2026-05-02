import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { createRussianValidationPipe, RussianHttpExceptionFilter } from './common/russian-http';
import { loadProducerEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = loadProducerEnv();
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(createRussianValidationPipe());
  app.useGlobalFilters(new RussianHttpExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('Producer API')
    .setDescription('Producer service for RabbitMQ events')
    .setVersion('1.0.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(env.port, '0.0.0.0');
}

void bootstrap();
