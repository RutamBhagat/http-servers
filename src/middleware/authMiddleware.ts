import { createMiddleware } from "hono/factory";
import { getBearerToken, validateJWT } from "../auth.js";
import { env } from "../env.js";

export type AuthContext = {
  userId: string;
};

export type AuthVariables = {
  auth: AuthContext;
};

export const authMiddleware = createMiddleware<{
  Variables: AuthVariables;
}>(async (c, next) => {
  const token = getBearerToken(c.req.header("authorization"));
  c.set("auth", {
    userId: validateJWT({ tokenString: token, secret: env.JWT_SECRET }),
  });
  await next();
});
