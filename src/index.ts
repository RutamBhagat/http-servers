import express from "express";
import type { Request, Response } from "express";
import { middlewareLogResponses } from "./middleware/middlewareLogResponses.js";

const app = express();
const PORT = 8080;

app.use(middlewareLogResponses);

app.use("/app", express.static("./src/app"));

app.get("/healthz", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/plain");
  res.status(200).send("OK");
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
