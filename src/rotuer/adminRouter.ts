import express from "express";
import type { Request, Response } from "express";
import { config } from "../config.js";
import { deleteUsers } from "../db/queries/users.js";
import { env } from "../env.js";

export const adminRouter = express.Router();

adminRouter.get("/metrics", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/html");
  res.send(`
    <html>
    <body>
        <h1>Welcome, Chirpy Admin</h1>
        <p>Chirpy has been visited ${config.api.fileserverHits} times!</p>
    </body>
    </html>
  `);
});

adminRouter.post("/reset", async (_req: Request, res: Response) => {
  if (env.PLATFORM !== "dev") {
    return res.status(403).send("Forbidden");
  }
  await deleteUsers();
  res.status(200).send("Users deleted");
});
