export type ErrorStatus = 400 | 401 | 402 | 403 | 404 | 500;

export class AppError extends Error {
  constructor(
    readonly code: ErrorStatus,
    message: string,
  ) {
    super(message);
  }
}

class BadRequestError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(401, message);
  }
}

class PaymentRequiredError extends AppError {
  constructor(message: string) {
    super(402, message);
  }
}

class ForbiddenError extends AppError {
  constructor(message: string) {
    super(403, message);
  }
}

class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, message);
  }
}

class InternalServerError extends AppError {
  constructor() {
    super(500, "Something went wrong on our end");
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
