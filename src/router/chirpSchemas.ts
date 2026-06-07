import { z } from "zod";

const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

export const chirpByIdParamsSchema = z.object({
  chirpId: z.uuid(),
});

export const createChirpBodySchema = z.object({
  body: z
    .string({ error: "Something went wrong" })
    .min(1, { error: "Something went wrong" })
    .max(140, { error: "Chirp is too long. Max length is 140" })
    .transform((body) =>
      body
        .split(" ")
        .map((word) => (profaneWords.has(word.toLowerCase()) ? "****" : word))
        .join(" "),
    ),
});

export type CreateChirpBody = z.infer<typeof createChirpBodySchema>;
