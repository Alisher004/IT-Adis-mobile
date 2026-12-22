import { Alert } from 'react-native';
import { AccessDeniedError, InvalidStateError, NotFoundError, ValidationFailedError } from '@/db/errors';
import { t } from '@/i18n/ky';

/** Переводит ошибку домена в понятный текст. Технические детали в интерфейс не выводятся. */
export function describeError(error: unknown): string {
  if (error instanceof ValidationFailedError) {
    return error.codes.map((code) => t.errors[code]).join('\n');
  }
  if (error instanceof AccessDeniedError) return t.common.forbidden;
  if (error instanceof NotFoundError) return t.common.notFound;
  if (error instanceof InvalidStateError) return t.common.invalidState;
  console.warn('Unexpected error', error);
  return t.common.unknownError;
}

export function showError(error: unknown): void {
  Alert.alert(t.common.error, describeError(error));
}
