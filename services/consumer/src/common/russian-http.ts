import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

type ExceptionResponseBody =
  | string
  | {
      message?: string | string[];
      statusCode?: number;
      error?: string;
    };

interface HttpRequestLike {
  url?: string;
}

interface HttpResponseLike {
  status: (statusCode: number) => {
    json: (body: unknown) => void;
  };
}

const STATUS_ERROR_LABELS: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Некорректный запрос',
  [HttpStatus.UNAUTHORIZED]: 'Требуется авторизация',
  [HttpStatus.FORBIDDEN]: 'Доступ запрещён',
  [HttpStatus.NOT_FOUND]: 'Ресурс не найден',
  [HttpStatus.CONFLICT]: 'Конфликт данных',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Ошибка обработки данных',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Слишком много запросов',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Внутренняя ошибка сервера',
  [HttpStatus.BAD_GATEWAY]: 'Ошибка шлюза',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'Сервис временно недоступен',
};

type TranslationRule = {
  pattern: RegExp;
  translate: (...groups: string[]) => string;
};

const VALIDATION_TRANSLATION_RULES: TranslationRule[] = [
  {
    pattern: /^property (.+) should not exist$/i,
    translate: (field) => `Поле ${field} не разрешено`,
  },
  {
    pattern: /^(.+) should not be empty$/i,
    translate: (field) => `Поле ${field} не должно быть пустым`,
  },
  {
    pattern: /^(.+) must be a string$/i,
    translate: (field) => `Поле ${field} должно быть строкой`,
  },
  {
    pattern: /^(.+) must be an object$/i,
    translate: (field) => `Поле ${field} должно быть объектом`,
  },
  {
    pattern: /^(.+) must be shorter than or equal to (\d+) characters$/i,
    translate: (field, length) => `Длина поля ${field} должна быть не больше ${length} символов`,
  },
  {
    pattern: /^(.+) must be longer than or equal to (\d+) characters$/i,
    translate: (field, length) => `Длина поля ${field} должна быть не меньше ${length} символов`,
  },
  {
    pattern: /^Cannot ([A-Z]+) (.+)$/i,
    translate: (method, routePath) => `Маршрут ${method.toUpperCase()} ${routePath} не найден`,
  },
  {
    pattern: /^Validation failed/i,
    translate: () => 'Ошибка валидации запроса',
  },
  {
    pattern: /^Unauthorized$/i,
    translate: () => 'Требуется авторизация',
  },
  {
    pattern: /^Forbidden resource$/i,
    translate: () => 'Доступ запрещён',
  },
  {
    pattern: /^Not Found$/i,
    translate: () => 'Ресурс не найден',
  },
];

function getStatusLabel(statusCode: number): string {
  return STATUS_ERROR_LABELS[statusCode] ?? 'Ошибка запроса';
}

function isResponseObject(
  value: ExceptionResponseBody,
): value is { message?: string | string[]; statusCode?: number; error?: string } {
  return typeof value === 'object' && value !== null;
}

function toMessageArray(value: string | string[] | undefined): string[] {
  if (!value) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function translateValidationMessage(message: string): string {
  for (const rule of VALIDATION_TRANSLATION_RULES) {
    const matched = rule.pattern.exec(message);
    if (matched) {
      return rule.translate(...matched.slice(1));
    }
  }

  return message;
}

function collectValidationMessages(errors: ValidationError[]): string[] {
  const messages: string[] = [];

  for (const error of errors) {
    if (error.constraints) {
      messages.push(...Object.values(error.constraints).map(translateValidationMessage));
    }

    if (error.children && error.children.length > 0) {
      messages.push(...collectValidationMessages(error.children));
    }
  }

  return messages;
}

function normalizeExceptionMessages(
  statusCode: number,
  response: ExceptionResponseBody,
): string[] {
  if (typeof response === 'string') {
    return [translateValidationMessage(response)];
  }

  if (isResponseObject(response)) {
    const mapped = toMessageArray(response.message).map(translateValidationMessage);
    if (mapped.length > 0) {
      return mapped;
    }
  }

  return [getStatusLabel(statusCode)];
}

export function createRussianValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    exceptionFactory: (errors: ValidationError[]) => {
      const messages = collectValidationMessages(errors);
      return new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        error: getStatusLabel(HttpStatus.BAD_REQUEST),
        message: messages.length > 0 ? messages : ['Ошибка валидации запроса'],
      });
    },
  });
}

function buildErrorResponse(
  statusCode: number,
  response: ExceptionResponseBody,
  path: string,
): {
  statusCode: number;
  error: string;
  message: string[];
  timestamp: string;
  path: string;
} {
  return {
    statusCode,
    error: getStatusLabel(statusCode),
    message: normalizeExceptionMessages(statusCode, response),
    timestamp: new Date().toISOString(),
    path,
  };
}

@Catch()
export class RussianHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<HttpResponseLike>();
    const request = context.getRequest<HttpRequestLike>();
    const path = request.url ?? '';

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse() as ExceptionResponseBody;
      response.status(statusCode).json(buildErrorResponse(statusCode, exceptionResponse, path));
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(
      buildErrorResponse(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'Произошла внутренняя ошибка сервера',
        path,
      ),
    );
  }
}
