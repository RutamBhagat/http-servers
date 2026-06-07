import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

export const env = createEnv({
  server: {
    DB_URL: z.url(),
    // NODE_ENV: z.enum(["development", "production"]),
    PLATFORM: z.enum(["dev", "prod"]),
    JWT_SECRET: z.string(),
    POLKA_KEY: z.string(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
