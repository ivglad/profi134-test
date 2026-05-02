# syntax=docker/dockerfile:1.7
FROM node:24-alpine AS base

WORKDIR /workspace

COPY package.json ./
COPY package-lock.json ./
COPY services/producer/package.json services/producer/package.json
COPY services/consumer/package.json services/consumer/package.json
COPY services/telegram-notifier/package.json services/telegram-notifier/package.json

RUN --mount=type=cache,target=/root/.npm npm install --workspaces --include-workspace-root --no-audit --no-fund

COPY . .

FROM base AS development

CMD ["npm", "run", "dev", "--workspace", "services/telegram-notifier"]
