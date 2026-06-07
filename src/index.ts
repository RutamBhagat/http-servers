import express from "express";
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import type { Request, Response, NextFunction } from "express";
import { middlewareLogResponses } from "./middleware/middlewareLogResponses.js";
import { middlewareMetricsInc } from "./middleware/middlewareMetricsInc.js";
import { apiRouter } from "./rotuer/apiRouter.js";
import { adminRouter } from "./rotuer/adminRouter.js";
import { ERROR } from "./errors/errors.js";
import { config } from "./config.js";
import { env } from "./env.js";

const migrationClient = postgres(env.DB_URL, { max: 1, onnotice: () => {} });
await migrate(drizzle(migrationClient), config.db.migrationConfig);

const app = express();
const PORT = 8080;

app.use(middlewareLogResponses);
app.use(express.json());

app.use("/app", middlewareMetricsInc);

app.use("/app", express.static("./src/app"));

app.use("/api", apiRouter);

app.use("/admin", adminRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ERROR.BadRequestError) {
    console.log(err);
    res.status(err.code).json({
      error: err.message,
    });
    return;
  } else if (err instanceof ERROR.UnauthorizedError) {
    console.log(err);
    res.status(err.code).json({
      error: err.message,
    });
    return;
  } else if (err instanceof ERROR.PaymentRequiredError) {
    console.log(err);
    res.status(err.code).json({
      error: err.message,
    });
    return;
  } else if (err instanceof ERROR.ForbiddenError) {
    console.log(err);
    res.status(err.code).json({
      error: err.message,
    });
    return;
  } else if (err instanceof ERROR.NotFoundError) {
    console.log(err);
    res.status(err.code).json({
      error: err.message,
    });
    return;
  } else if (err instanceof ERROR.InternalServerError) {
    console.log(err);
    res.status(err.code).json({
      error: err.message,
    });
    return;
  } else {
    console.log(err);
    res.status(500).json({
      error: "Something went wrong on our end",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
