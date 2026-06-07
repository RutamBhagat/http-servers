import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import ms from "ms";
import { checkPasswordHash, hashPassword, makeJWT } from "../auth.js";
import {
  createChirp,
  deleteChirpById,
  getChirpById,
  getChirps,
} from "../db/queries/chirps.js";
import {
  createUser,
  findUser,
  findValidRefreshToken,
  saveRefreshToken,
  userResponseSchema,
  revokeRefreshToken,
  updateUser,
  upgradeToChirpyRed,
} from "../db/queries/users.js";
import { env } from "../env.js";
import { ERROR } from "../errors/errors.js";
import {
  authMiddleware,
  authorizationHeaderValidator,
  makeRefreshToken,
  polkaAPIKeyHeaderValidator,
  type AuthVariables,
} from "../middleware/authMiddleware.js";
import {
  chirpByIdParamsSchema,
  createChirpBodySchema,
} from "./chirpSchemas.js";
import {
  polkaWebhookSchema,
  userCredentialsSchema,
  userUpgradedWebhookSchema,
} from "./userSchemas.js";
import z from "zod";

export const apiRouter = new Hono<{ Variables: AuthVariables }>();

apiRouter.get("/healthz", (c) => c.text("OK"));

apiRouter.get(
  "/chirps",
  zValidator(
    "query",
    z.object({
      authorId: z.string().optional(),
      sort: z.enum(["asc", "desc"]).optional(),
    }),
  ),
  async (c) => {
    const { authorId, sort } = c.req.valid("query");
    return c.json(await getChirps({ authorId, sort }));
  },
);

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

apiRouter.delete(
  "/chirps/:chirpId",
  zValidator("param", chirpByIdParamsSchema),
  authMiddleware,
  async (c) => {
    const { chirpId } = c.req.valid("param");
    const { userId } = c.get("auth");

    await deleteChirpById({
      id: chirpId,
      userId,
    });

    return c.body(null, 204);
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

apiRouter.put(
  "/users",
  authMiddleware,
  zValidator("json", userCredentialsSchema),
  async (c) => {
    const { userId } = c.get("auth");
    const { email, password } = c.req.valid("json");
    const user = await updateUser(userId, {
      email,
      hashedPassword: await hashPassword(password),
    });
    return c.json(user, 200);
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

apiRouter.post(
  "/polka/webhooks",
  polkaAPIKeyHeaderValidator,
  zValidator("json", polkaWebhookSchema),
  async (c) => {
    const webhook = c.req.valid("json");

    if (webhook.event !== "user.upgraded") {
      return c.body(null, 204);
    }

    const upgradedWebhook = userUpgradedWebhookSchema.parse(webhook);

    await upgradeToChirpyRed(upgradedWebhook.data.userId);

    return c.body(null, 204);
  },
);
