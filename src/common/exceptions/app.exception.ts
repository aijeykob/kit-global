import { HttpException, HttpStatus } from '@nestjs/common';
import { MessageKey } from '../i18n/messages';

export class AppException extends HttpException {
  constructor(
    public readonly key: MessageKey,
    status: HttpStatus,
    public readonly metadata?: Record<string, unknown>,
  ) {
    super({ key, metadata }, status);
  }
}
