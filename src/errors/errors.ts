class BadRequestError extends Error {
  readonly code = 400;

  constructor(message: string) {
    super(message);
  }
}

class UnauthorizedError extends Error {
  readonly code = 401;

  constructor(message: string) {
    super(message);
  }
}

class PaymentRequiredError extends Error {
  readonly code = 402;

  constructor(message: string) {
    super(message);
  }
}

class ForbiddenError extends Error {
  readonly code = 403;

  constructor(message: string) {
    super(message);
  }
}

class NotFoundError extends Error {
  readonly code = 404;

  constructor(message: string) {
    super(message);
  }
}

class InternalServerError extends Error {
  readonly code = 500;

  constructor() {
    super("Something went wrong on our end");
  }
}

export const ERROR = {
  BadRequestError,
  UnauthorizedError,
  PaymentRequiredError,
  ForbiddenError,
  NotFoundError,
  InternalServerError,
} as const;
