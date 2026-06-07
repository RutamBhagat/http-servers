import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { checkPasswordHash, hashPassword, makeJWT } from "../auth.js";
import { createChirp, getChirpById, getChirps } from "../db/queries/chirps.js";
import { createUser, findUser, userResponseSchema } from "../db/queries/users.js";
import { env } from "../env.js";
import { ERROR } from "../errors/errors.js";
import { authMiddleware, type AuthVariables } from "../middleware/authMiddleware.js";
import {
  chirpByIdParamsSchema,
  createChirpBodySchema,
} from "./chirpSchemas.js";
import { userCredentialsSchema } from "./userSchemas.js";

export const apiRouter = new Hono<{ Variables: AuthVariables }>();

apiRouter.get("/healthz", (c) => c.text("OK"));

apiRouter.get("/chirps", async (c) => c.json(await getChirps()));

apiRouter.get(
  "/chirps/:chirpId",
  zValidator("param", chirpByIdParamsSchema),
  async (c) => {
    const { chirpId } = c.req.valid("param");
    const chirp = await getChirpById(chirpId);

    if (!chirp) {
      throw new ERROR.NotFoundError("Chirp not found");
    }

    return c.json(chirp);
  },
);

apiRouter.post(
  "/chirps",
  authMiddleware,
  zValidator("json", createChirpBodySchema, (result, c) => {
    if (!result.success) {
      return c.json({ error: result.error.issues[0]?.message }, 400);
    }
  }),
  async (c) => {
    const { body } = c.req.valid("json");
    const { userId } = c.get("auth");
    const chirp = await createChirp({ body, userId });

    return c.json(chirp, 201);
  },
);

apiRouter.post("/users", zValidator("json", userCredentialsSchema), async (c) => {
  const { email, password } = c.req.valid("json");
  const user = await createUser({
    email,
    hashedPassword: await hashPassword(password),
  });

  return c.json(user, 201);
});

apiRouter.post("/login", zValidator("json", userCredentialsSchema), async (c) => {
  const { email, password, expiresInSeconds } = c.req.valid("json");
  const user = await findUser(email);
  const isPasswordValid = await checkPasswordHash({
    password,
    hash: user.hashedPassword,
  });

  if (!isPasswordValid) {
    throw new ERROR.UnauthorizedError("incorrect email or password");
  }

  const token = makeJWT({
    userID: user.id,
    expiresIn: expiresInSeconds,
    secret: env.JWT_SECRET,
  });

  return c.json({ ...userResponseSchema.parse(user), token });
});
