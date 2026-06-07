import type { Request } from "express";
import { z } from "zod";
import { ERROR } from "../errors/errors.js";

const requestInput = (req: Request) => ({
  body: req.body,
  params: req.params,
  query: req.query,
});

export function parseRequest<T extends z.ZodType>(schema: T, req: Request): z.infer<T> {
  const result = schema.safeParse(requestInput(req));
  if (!result.success) {
    throw new ERROR.BadRequestError(result.error.message);
  }
  return result.data;
}

export function safeParseRequest<T extends z.ZodType>(schema: T, req: Request) {
  return schema.safeParse(requestInput(req));
}
