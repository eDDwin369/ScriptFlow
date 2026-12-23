import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'object' && body !== null) {
        const record = body as Record<string, unknown>;
        response.status(status).json({
          statusCode: status,
          code: typeof record.code === 'string' ? record.code : HttpStatus[status] ?? 'ERROR',
          message:
            typeof record.message === 'string'
              ? record.message
              : Array.isArray(record.message)
                ? record.message.join(', ')
                : exception.message,
          ...(record.details ? { details: record.details } : {}),
        });
        return;
      }

      response.status(status).json({
        statusCode: status,
        code: HttpStatus[status] ?? 'ERROR',
        message: String(body),
      });
      return;
    }

    this.logger.error('Unhandled exception', exception instanceof Error ? exception.stack : String(exception));

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    });
  }
}
