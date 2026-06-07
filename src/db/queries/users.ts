import { db } from "../index.js";
import { users } from "../schema.js";
import type { NewUser } from "../schema.js";
import type { User } from "../schema.js";
import { ERROR } from "../../errors/errors.js";
import z from "zod";
import { eq } from "drizzle-orm";

export const userResponseSchema = z.object({
  id: z.uuid(),
  email: z.email(),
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
