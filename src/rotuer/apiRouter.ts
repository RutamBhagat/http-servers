import express from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { ERROR } from "../errors/errors.js";
import { createUser } from "../db/queries/users.js";

export const apiRouter = express.Router();

apiRouter.get("/healthz", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/plain");
  res.status(200).send("OK");
});

const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

const bodySchema = z.object({
  body: z
    .string({ error: "Something went wrong" })
    .min(1, { error: "Something went wrong" })
    .max(140, { error: "Chirp is too long" })
    .transform((body) =>
      body
        .split(" ")
        .map((word) => (profaneWords.has(word.toLowerCase()) ? "****" : word))
        .join(" "),
    ),
});

apiRouter.post("/validate_chirp", (req: Request, res: Response) => {
  const result = bodySchema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    if (issue.path[0] === "body" && issue.code === "too_big") {
      throw new ERROR.BadRequestError("Chirp is too long. Max length is 140");
    }
    return res.status(500).json({ error: issue.message });
  }
  return res.status(200).json({
    cleanedBody: result.data.body,
  });
});

const insertUserSchema = z.object({
  email: z.email(),
});

apiRouter.post("/users", async (req: Request, res: Response) => {
  const result = insertUserSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.message });
  }
  const user = await createUser({ email: result.data.email });
  res.status(201).json(user);
});
