import type { RequestHandler } from "express";
import { getBearerToken, validateJWT } from "../auth.js";
import { env } from "../env.js";

export type AuthLocals = {
  userId: string;
};

export const authMiddleware: RequestHandler = (req, res, next) => {
  const token = getBearerToken(req);
  res.locals.userId = validateJWT({ tokenString: token, secret: env.JWT_SECRET });
  next();
};
