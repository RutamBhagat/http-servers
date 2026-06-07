import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { ParsedQs } from "qs";
import { z } from "zod";
import { ERROR } from "../errors/errors.js";

const requestInput = (req: Request) => ({
  body: req.body,
  params: req.params,
  query: req.query,
});

export type ValidatedLocals<T extends z.ZodType> = {
  input: z.infer<T>;
};

export type ValidationErrorHandler = (
  error: z.ZodError,
  req: Request,
  res: Response,
  next: NextFunction,
) => void;

export function zValidator<T extends z.ZodType>(
  schema: T,
  onError?: ValidationErrorHandler,
): RequestHandler<ParamsDictionary, unknown, unknown, ParsedQs, ValidatedLocals<T>> {
  return (req, res, next) => {
    const result = schema.safeParse(requestInput(req));
    if (!result.success) {
      if (onError) return onError(result.error, req, res, next);
      return next(new ERROR.BadRequestError(result.error.message));
    }

    res.locals.input = result.data;
    return next();
  };
}
