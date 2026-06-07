import { createMiddleware } from "hono/factory";
import { validateJWT } from "../auth.js";
import { env } from "../env.js";
import { ERROR } from "../errors/errors.js";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

type AuthContext = {
  userId: string;
};

export type AuthVariables = {
  auth: AuthContext;
};

export const authMiddleware = createMiddleware<{
  Variables: AuthVariables;
}>(async (c, next) => {
  const result = bearerTokenSchema.safeParse(c.req.header("authorization"));

  if (!result.success) {
    throw new ERROR.UnauthorizedError("missing authorization header");
  }

  c.set("auth", {
    userId: validateJWT({ tokenString: result.data, secret: env.JWT_SECRET }),
  });

  await next();
});

export const bearerTokenSchema = z
  .string()
  .regex(/^Bearer \S+$/)
  .transform((header) => header.slice("Bearer ".length));

const authorizationHeaderSchema = z.object({
  authorization: bearerTokenSchema,
});

export const authorizationHeaderValidator = zValidator(
  "header",
  authorizationHeaderSchema,
  (result) => {
    if (!result.success) {
      throw new ERROR.UnauthorizedError("missing authorization header");
    }
  },
);

const polkaAPIKeyHeaderSchema = z.object({
  authorization: z
    .string()
    .regex(/^ApiKey \S+$/)
    .transform((header) => header.slice("ApiKey ".length))
    .pipe(z.literal(env.POLKA_KEY)),
});

export const polkaAPIKeyHeaderValidator = zValidator(
  "header",
  polkaAPIKeyHeaderSchema,
  (result) => {
    if (!result.success) {
      throw new ERROR.UnauthorizedError("missing authorization header");
    }
  },
);

export function makeRefreshToken(): string {
  return randomBytes(32).toString("hex");
}
