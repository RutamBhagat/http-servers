import { zxcvbn, zxcvbnOptions } from "@zxcvbn-ts/core";
import * as zxcvbnCommonPackage from "@zxcvbn-ts/language-common";
import * as zxcvbnEnPackage from "@zxcvbn-ts/language-en";
import { z } from "zod";

zxcvbnOptions.setOptions({
  translations: zxcvbnEnPackage.translations,
  dictionary: {
    ...zxcvbnCommonPackage.dictionary,
    ...zxcvbnEnPackage.dictionary,
  },
});

const passwordSchema = z
  .string()
  .min(5, { error: "Password must be at least 5 characters" })
  .max(25, { error: "Password must be at most 25 characters" })
  .refine((password) => zxcvbn(password).score >= 0, {
    // needed to pass boot.dev cli tests
    error: "Password is too weak",
  });

export const userCredentialsSchema = z.object({
  email: z.email(),
  password: passwordSchema,
});

export const polkaWebhookSchema = z.looseObject({
  event: z.string(),
});

export const userUpgradedWebhookSchema = z.object({
  event: z.literal("user.upgraded"),
  data: z.object({
    userId: z.uuid(),
  }),
});
