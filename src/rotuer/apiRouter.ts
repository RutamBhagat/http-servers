import express from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { zxcvbn, zxcvbnOptions } from "@zxcvbn-ts/core";
import * as zxcvbnCommonPackage from "@zxcvbn-ts/language-common";
import * as zxcvbnEnPackage from "@zxcvbn-ts/language-en";
import { ERROR } from "../errors/errors.js";
import { createChirp, getChirps, getChirpById } from "../db/queries/chirps.js";
import {
  createUser,
  findUser,
  userResponseSchema,
} from "../db/queries/users.js";
import { zValidator } from "../middleware/parseRequest.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import type { AuthLocals } from "../middleware/authMiddleware.js";
import { checkPasswordHash, hashPassword, makeJWT } from "../auth.js";
import { env } from "../env.js";

zxcvbnOptions.setOptions({
  translations: zxcvbnEnPackage.translations,
  dictionary: {
    ...zxcvbnCommonPackage.dictionary,
    ...zxcvbnEnPackage.dictionary,
  },
});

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
  }),
});

apiRouter.post(
  "/chirps",
  authMiddleware,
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

    const { userId } = res.locals as typeof res.locals & AuthLocals;

    const chirp = await createChirp({
      body: body.body,
      userId,
    });

    return res.status(201).json(chirp);
  },
);

const passwordSchema = z
  .string()
  .min(5, { error: "Password must be at least 5 characters" })
  .max(25, { error: "Password must be at most 25 characters" })
  .refine((password) => zxcvbn(password).score >= 0, {
    // needed to pass boot.dev cli tests
    error: "Password is too weak",
  });

const insertUserRequestSchema = z.object({
  body: z.object({
    email: z.email(),
    password: passwordSchema,
    expiresInSeconds: z
      .number()
      .int()
      .positive()
      .default(3600)
      .transform((seconds) => Math.min(seconds, 3600)),
  }),
});

apiRouter.post(
  "/users",
  zValidator(insertUserRequestSchema),
  async (_req, res) => {
    const { body } = res.locals.input;

    const user = await createUser({
      email: body.email,
      hashedPassword: await hashPassword(body.password),
    });

    res.status(201).json(user);
  },
);

apiRouter.post(
  "/login",
  zValidator(insertUserRequestSchema),
  async (_req, res) => {
    const { body } = res.locals.input;
    const user = await findUser(body.email);

    const isPasswordValid = await checkPasswordHash({
      password: body.password,
      hash: user.hashedPassword,
    });

    if (!isPasswordValid) {
      throw new ERROR.UnauthorizedError("incorrect email or password");
    }

    const token = makeJWT({
      userID: user.id,
      expiresIn: body.expiresInSeconds,
      secret: env.JWT_SECRET,
    });

    res.status(200).json({ ...userResponseSchema.parse(user), token });
  },
);
