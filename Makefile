.ONESHELL:
.NOTPARALLEL:
default: help

ENV_FILE_BASE = .env
DOCKER_COMPOSE = docker compose --env-file $(ENV_FILE_BASE)

COLOR_INFO = \033[36m
COLOR_SUCCESS = \033[32m
COLOR_ERROR = \033[31m
COLOR_RESET = \033[0m

.PHONY: help
help: ## Список доступных команд
	@egrep -h '\s##\s' Makefile | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "$(COLOR_INFO)%-18s$(COLOR_RESET) %s\n", $$1, $$2}'

.PHONY: env
env: ## Создать .env из шаблона
	@if [ ! -f $(ENV_FILE_BASE) ]; then cp .env.example $(ENV_FILE_BASE); echo "Создан $(ENV_FILE_BASE)"; else echo "$(ENV_FILE_BASE) уже существует"; fi

.PHONY: init
init: env env-check config build up ps ## Полная первичная инициализация dev-проекта

.PHONY: config
config: ## Проверить docker compose конфигурацию
	@$(DOCKER_COMPOSE) config > /dev/null && echo "$(COLOR_SUCCESS)docker compose config OK$(COLOR_RESET)"

.PHONY: env-check
env-check: ## Проверить env-контракт (.env == .env.example, без .env.dev*)
	@node scripts/check-env-parity.js

.PHONY: build
build: ## Собрать dev-образы
	@$(DOCKER_COMPOSE) build

.PHONY: up
up: ## Запустить dev-контур
	@$(DOCKER_COMPOSE) up -d

.PHONY: down
down: ## Остановить dev-контур
	@$(DOCKER_COMPOSE) down

.PHONY: restart
restart: ## Пересоздать dev-контур
	@$(DOCKER_COMPOSE) up -d --force-recreate

.PHONY: logs
logs: ## Логи dev-контура
	@$(DOCKER_COMPOSE) logs -f

.PHONY: ps
ps: ## Статус dev-контейнеров
	@$(DOCKER_COMPOSE) ps

.PHONY: lint
lint: ## Линт TypeScript кода
	@npm run lint

.PHONY: typecheck
typecheck: ## TypeScript typecheck
	@npm run typecheck

.PHONY: test
test: ## Полный набор тестов (unit + integration + e2e)
	@npm run test

.PHONY: clean
clean: ## Остановить dev-контур и удалить orphan containers
	@$(DOCKER_COMPOSE) down --remove-orphans
