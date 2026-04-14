import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { I18nService } from '../i18n/i18n.service';
import { AppException } from '../exceptions/app.exception';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly i18nService: I18nService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const rawLangHeader = request.headers['accept-language'] as
      | string
      | string[]
      | undefined;
    const lang = Array.isArray(rawLangHeader)
      ? rawLangHeader[0]
      : rawLangHeader;

    if (exception instanceof AppException) {
      response.status(exception.getStatus()).json({
        key: exception.key,
        message: this.i18nService.t(exception.key, lang),
        metadata: exception.metadata,
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      response.status(status).json(payload);
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      key: 'COMMON_INTERNAL_ERROR',
      message: this.i18nService.t('COMMON_INTERNAL_ERROR', lang),
    });
  }
}
