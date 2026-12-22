import type { ValidationCode } from '@/domain/validation';

/** Пользователь не имеет права на это действие или на эту запись. */
export class AccessDeniedError extends Error {
  constructor() {
    super('ACCESS_DENIED');
    this.name = 'AccessDeniedError';
  }


} git commit -m "nre"



export class NotFoundError extends Error {
  constructor() {
    super('NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

/** Действие недопустимо для текущего состояния, например, менять уже сданную попытку. */
export class InvalidStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidStateError';
  }
}

export class ValidationFailedError extends Error {
  codes: ValidationCode[];

  constructor(codes: ValidationCode[]) {
    super(codes.join(', '));
    this.name = 'ValidationFailedError';
    this.codes = codes;
  }
}
