import { asc, desc, eq } from "drizzle-orm";
import { db } from "../index.js";
import { chirps } from "../schema.js";
import type { NewChirp } from "../schema.js";
import { ERROR } from "../../errors/errors.js";

export async function createChirp(chirp: NewChirp) {
  const [result] = await db.insert(chirps).values(chirp).returning();

  if (!result) {
    throw new Error("Failed to create chirp");
  }

  return result;
}

export async function getChirps({
  authorId,
  sort,
}: {
  authorId?: string;
  sort?: "asc" | "desc";
}) {
  const allChirps = await db
    .select()
    .from(chirps)
    .where(authorId ? eq(chirps.userId, authorId) : undefined)
    .orderBy(sort === "desc" ? desc(chirps.createdAt) : asc(chirps.createdAt));
  return allChirps;
}

export async function getChirpById(id: string) {
  const [chirp] = await db.select().from(chirps).where(eq(chirps.id, id));

  if (!chirp) {
    throw new ERROR.NotFoundError("Chirp not found");
  }

  return chirp;
}

export async function deleteChirpById({
  id,
  userId,
}: {
  id: string;
  userId: string;
}) {
  const chirp = await getChirpById(id);

  if (chirp.userId !== userId) {
    throw new ERROR.ForbiddenError(
      "You are not authorized to delete this chirp",
    );
  }

  const [deletedChirp] = await db
    .delete(chirps)
    .where(eq(chirps.id, id))
    .returning();

  return deletedChirp;
}
