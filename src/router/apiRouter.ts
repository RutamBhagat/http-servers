import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import ms from "ms";
import {
  checkPasswordHash,
  hashPassword,
  makeJWT,
  makeRefreshToken,
} from "../auth.js";
import { createChirp, getChirpById, getChirps } from "../db/queries/chirps.js";
import {
  createUser,
  findUser,
  findValidRefreshToken,
  saveRefreshToken,
  userResponseSchema,
  revokeRefreshToken,
} from "../db/queries/users.js";
import { env } from "../env.js";
import { ERROR } from "../errors/errors.js";
import {
  authMiddleware,
  type AuthVariables,
} from "../middleware/authMiddleware.js";
import {
  chirpByIdParamsSchema,
  createChirpBodySchema,
} from "./chirpSchemas.js";
import {
  authorizationHeaderValidator,
  userCredentialsSchema,
} from "./userSchemas.js";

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

apiRouter.post(
  "/users",
  zValidator("json", userCredentialsSchema),
  async (c) => {
    const { email, password } = c.req.valid("json");
    const user = await createUser({
      email,
      hashedPassword: await hashPassword(password),
    });

    return c.json(user, 201);
  },
);

apiRouter.post(
  "/login",
  zValidator("json", userCredentialsSchema),
  async (c) => {
    const { email, password } = c.req.valid("json");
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
      expiresIn: ms("1 hour") / 1000,
      secret: env.JWT_SECRET,
    });

    const refreshTokenData = await saveRefreshToken({
      token: makeRefreshToken(),
      expiresAt: new Date(Date.now() + ms("60 days")),
      userId: user.id,
    });

    return c.json({
      ...userResponseSchema.parse(user),
      token,
      refreshToken: refreshTokenData.token,
    });
  },
);

apiRouter.post("/refresh", authorizationHeaderValidator, async (c) => {
  const refreshToken = await findValidRefreshToken(
    c.req.valid("header").authorization,
  );

  return c.json(
    {
      token: makeJWT({
        userID: refreshToken.userId,
        expiresIn: ms("1 hour") / 1000,
        secret: env.JWT_SECRET,
      }),
    },
    200,
  );
});

apiRouter.post("/revoke", authorizationHeaderValidator, async (c) => {
  await revokeRefreshToken(c.req.valid("header").authorization);
  return c.body(null, 204);
});
