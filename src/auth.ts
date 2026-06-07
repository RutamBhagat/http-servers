import { hash, verify } from "argon2";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import type { Request } from "express";
import { ERROR } from "./errors/errors.js";

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export function checkPasswordHash({
  password,
  hash,
}: {
  password: string;
  hash: string;
}): Promise<boolean> {
  return verify(hash, password);
}

type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;

export function makeJWT({
  userID,
  expiresIn,
  secret,
}: {
  userID: string;
  expiresIn: number;
  secret: string;
}): string {
  const payload: payload = {
    iss: "chirpy",
    sub: userID,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresIn,
  };
  return jwt.sign(payload, secret);
}

export function validateJWT({
  tokenString,
  secret,
}: {
  tokenString: string;
  secret: string;
}): string {
  try {
    const payload = jwt.verify(tokenString, secret);
    if (typeof payload === "string" || typeof payload.sub !== "string") {
      throw new ERROR.UnauthorizedError("invalid token");
    }
    return payload.sub;
  } catch {
    throw new ERROR.UnauthorizedError("invalid token");
  }
}

export function getBearerToken(req: Request): string {
  const [scheme, token] = req.get("authorization")?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    throw new ERROR.UnauthorizedError("missing authorization header");
  }
  return token;
}
