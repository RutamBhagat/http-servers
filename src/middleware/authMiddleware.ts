import { createMiddleware } from "hono/factory";
import { bearerTokenSchema, validateJWT } from "../auth.js";
import { env } from "../env.js";
import { ERROR } from "../errors/errors.js";

export type AuthContext = {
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
