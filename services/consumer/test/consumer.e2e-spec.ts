import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createRussianValidationPipe, RussianHttpExceptionFilter } from '../src/common/russian-http';
import { RabbitPublisherService } from '../src/rmq/rabbit-publisher.service';

describe('Consumer e2e', () => {
  let app: INestApplication;
  let httpServer: Parameters<typeof request>[0];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(RabbitPublisherService)
      .useValue({
        publishNotification: jest.fn(),
        publishRetryEvent: jest.fn(),
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(createRussianValidationPipe());
    app.useGlobalFilters(new RussianHttpExceptionFilter());
    await app.init();
    httpServer = app.getHttpServer() as Parameters<typeof request>[0];
  });

  afterAll(async () => {
    await app.close();
  });

  it('/health (GET)', async () => {
    await request(httpServer).get('/health').expect(200);
  });

  it('returns russian 404 message for missing route', async () => {
    const response = await request(httpServer).get('/missing-route').expect(404);
    const body = response.body as { message?: string[] };
    expect(body.message).toContain('Маршрут GET /missing-route не найден');
  });
});
