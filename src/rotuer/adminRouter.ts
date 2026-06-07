import express from "express";
import type { Request, Response } from "express";
import { config } from "../config.js";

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

adminRouter.post("/reset", (_req: Request, res: Response) => {
  config.api.fileserverHits = 0;
  res.setHeader("Content-Type", "text/plain");
  res.status(200).send(`Hits: ${config.api.fileserverHits}`);
});
