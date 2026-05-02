# profi134-test

Тестовое приложение на **NestJS + RabbitMQ + Telegram Bot API**.

Состав:
- **producer** — принимает HTTP-событие и публикует его в RabbitMQ;
- **consumer** — читает событие из RabbitMQ и формирует уведомление;
- **telegram-notifier** — отправляет уведомление в Telegram;
- **rabbitmq** — брокер сообщений;
- **nginx** — единая dev-точка входа.

## Быстрый запуск (dev)

### Требования
- Docker + Docker Compose
- Node.js 22+ и npm (для локальных проверок)

### Шаги
```bash
make init
```

`make init` выполняет полный первичный bootstrap:
`env -> env-check -> config -> build -> up -> ps`.

После инициализации:
```bash
make up     # поднять dev-контур
make down   # остановить dev-контур
```

## Полезные URL (по умолчанию)
- API ingress (nginx): `http://localhost:28080`
- Producer health: `http://localhost:28080/producer/health`
- Producer Swagger: `http://localhost:28080/producer/api/docs`
- Consumer health: `http://localhost:28080/consumer/health`
- Consumer Swagger: `http://localhost:28080/consumer/api/docs`
- Notifier health: `http://localhost:28080/telegram/health`
- Notifier Swagger: `http://localhost:28080/telegram/api/docs`
- RabbitMQ UI: `http://localhost:15672` (`guest/guest`)

## Пример отправки события
```bash
curl -X POST "http://localhost:28080/producer/events" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "order.created",
    "payload": {"orderId": "A-100", "amount": 1500},
    "chatId": "123456789"
  }'
```

## Проверки качества
```bash
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
```

## Важно
Перед реальной отправкой в Telegram заполните в `.env`:
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_DEFAULT_CHAT_ID`
