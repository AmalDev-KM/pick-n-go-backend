import { defineConfig, env } from "prisma/config";

// The Prisma CLI does not load .env by itself.
process.loadEnvFile();

export default defineConfig({
  // Folder: schema.prisma + every model file under prisma/models
  schema: "prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --env-file=.env --loader ts-node/esm prisma/seed.ts",
  },
  datasource: {
    // Migrations need Neon's direct (non-pooled) connection.
    url: env("DIRECT_URL"),
  },
});
