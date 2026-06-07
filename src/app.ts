import { Hono } from "hono";
import { AppError } from "./errors/errors.js";
import { middlewareLogResponses } from "./middleware/middlewareLogResponses.js";
import { adminRouter } from "./router/adminRouter.js";
import { apiRouter } from "./router/apiRouter.js";

export const app = new Hono();

app.use(middlewareLogResponses);

app.onError((err, c) => {
  console.error(err);

  if (err instanceof AppError) {
    return c.json({ error: err.message }, err.code);
  }

  return c.json({ error: "Something went wrong on our end" }, 500);
});

app.route("/api", apiRouter);
app.route("/admin", adminRouter);
