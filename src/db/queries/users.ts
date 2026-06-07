import { db } from "../index.js";
import { refreshTokens, users } from "../schema.js";
import type { NewUser } from "../schema.js";
import type { User } from "../schema.js";
import { ERROR } from "../../errors/errors.js";
import z from "zod";
import { and, eq, gt, isNull } from "drizzle-orm";

export const userResponseSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  isChirpyRed: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export async function createUser(user: NewUser) {
  const [result] = await db
    .insert(users)
    .values(user)
    .onConflictDoNothing()
    .returning({
      id: users.id,
      email: users.email,
      isChirpyRed: users.isChirpyRed,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    });

  if (!result) throw new ERROR.BadRequestError("User already exists");

  return userResponseSchema.parse(result);
}

export async function findUser(email: string) {
  const [result] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!result) throw new ERROR.UnauthorizedError("incorrect email or password");

  return result;
}

export async function deleteUsers() {
  await db.delete(users);
}

export async function saveRefreshToken({
  token,
  expiresAt,
  userId,
}: {
  token: string;
  expiresAt: Date;
  userId: string;
}) {
  const [result] = await db
    .insert(refreshTokens)
    .values({
      token,
      expiresAt,
      userId,
    })
    .returning();

  if (!result) throw new Error("Failed to save refresh token");

  return result;
}

export async function findValidRefreshToken(token: string) {
  const [result] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.token, token),
        gt(refreshTokens.expiresAt, new Date()),
        isNull(refreshTokens.revokedAt),
      ),
    )
    .limit(1);

  if (!result) throw new ERROR.UnauthorizedError("invalid refresh token");

  return result;
}

export async function revokeRefreshToken(token: string) {
  const [result] = await db
    .update(refreshTokens)
    .set({
      revokedAt: new Date(),
    })
    .where(eq(refreshTokens.token, token))
    .returning();

  if (!result) throw new Error("Failed to revoke refresh token");

  return result;
}

export async function updateUser(userId: string, updates: Partial<User>) {
  const [result] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning();

  if (!result) throw new Error("Failed to update user");

  return userResponseSchema.parse(result);
}

export async function upgradeToChirpyRed(userId: string) {
  const [result] = await db
    .update(users)
    .set({
      isChirpyRed: true,
    })
    .where(eq(users.id, userId))
    .returning();

  if (!result) throw new ERROR.NotFoundError("User not found");

  return userResponseSchema.parse(result);
}
