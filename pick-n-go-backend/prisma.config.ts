import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// The Prisma CLI does not load .env by itself. Load it when present
// (local development). CI has no .env, and generate/validate don't need it.
if (existsSync(".env")) {
  process.loadEnvFile();
}

export default defineConfig({
  // Folder: schema.prisma + every model file under prisma/models
  schema: "prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --env-file=.env --loader ts-node/esm prisma/seed.ts",
  },
  datasource: {
    // Migrations need Neon's direct (non-pooled) connection.
    // Only commands that talk to the database (migrate, seed, studio) need it.
    url: process.env.DIRECT_URL ?? "",
  },
});
