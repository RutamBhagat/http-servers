import { createMiddleware } from "hono/factory";
import { config } from "../config.js";

export const middlewareMetricsInc = createMiddleware(async (_c, next) => {
  config.api.fileserverHits++;
  await next();
});
