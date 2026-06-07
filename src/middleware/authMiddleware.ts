import type { RequestHandler } from "express";
import { getBearerToken, validateJWT } from "../auth.js";
import { env } from "../env.js";
import { ERROR } from "../errors/errors.js";

export type AuthContext = {
  userId: string;
};

export const authMiddleware: RequestHandler = (req, res, next) => {
  const token = getBearerToken(req);
  res.locals.auth = {
    userId: validateJWT({ tokenString: token, secret: env.JWT_SECRET }),
  };
  next();
};

export function requireAuthLocals(locals: Express.Locals): AuthContext {
  if (!locals.auth) {
    throw new ERROR.InternalServerError();
  }

  return locals.auth;
}
