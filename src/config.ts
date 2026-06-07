import type { MigrationConfig } from "drizzle-orm/migrator";
import { env } from "./env.js";

type APIConfig = {
  fileserverHits: number;
};

type DBConfig = {
  migrationConfig: MigrationConfig;
};

type Config = {
  api: APIConfig;
  db: DBConfig;
};

export const config: Config = {
  api: {
    fileserverHits: 0,
  },
  db: {
    migrationConfig: {
      migrationsFolder: "./src/db/migrations",
    },
  },
};
