import { createMiddleware } from "hono/factory";

export const middlewareLogResponses = createMiddleware(async (c, next) => {
  await next();

  const status = c.res.status;
  if (status < 200 || status >= 300) {
    console.log(`[NON-OK] ${c.req.method} ${c.req.path} - Status: ${status}`);
  }
});
