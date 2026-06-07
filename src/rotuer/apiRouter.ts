import express from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { ERROR } from "../errors/errors.js";
import { createChirp, getChirps, getChirpById } from "../db/queries/chirps.js";
import { createUser } from "../db/queries/users.js";
import { zValidator } from "../middleware/parseRequest.js";

export const apiRouter = express.Router();

apiRouter.get("/healthz", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/plain");
  res.status(200).send("OK");
});

apiRouter.get("/chirps", async (_req: Request, res: Response) => {
  const chirps = await getChirps();
  res.status(200).json(chirps);
});

const chirpByIdRequestSchema = z.object({
  params: z.object({
    chirpId: z.uuid(),
  }),
});

apiRouter.get(
  "/chirps/:chirpId",
  zValidator(chirpByIdRequestSchema),
  async (_req, res) => {
    const { params } = res.locals.input;

    const chirp = await getChirpById(params.chirpId);
    if (!chirp) {
      throw new ERROR.NotFoundError("Chirp not found");
    }

    res.status(200).json(chirp);
  },
);

const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

const createChirpRequestSchema = z.object({
  body: z.object({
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
    userId: z.uuid(),
  }),
});

apiRouter.post(
  "/chirps",
  zValidator(createChirpRequestSchema, (error, _req, res, next) => {
    const issue = error.issues[0];
    if (
      issue?.path[0] === "body" &&
      issue?.path[1] === "body" &&
      issue?.code === "too_big"
    ) {
      return next(
        new ERROR.BadRequestError("Chirp is too long. Max length is 140"),
      );
    }
    return res.status(500).json({ error: issue?.message });
  }),
  async (_req, res) => {
    const { body } = res.locals.input;

    const chirp = await createChirp({
      body: body.body,
      userId: body.userId,
    });

    return res.status(201).json(chirp);
  },
);

const insertUserRequestSchema = z.object({
  body: z.object({
    email: z.email(),
  }),
});

apiRouter.post(
  "/users",
  zValidator(insertUserRequestSchema),
  async (_req, res) => {
    const { body } = res.locals.input;

    const user = await createUser({ email: body.email });

    res.status(201).json(user);
  },
);
