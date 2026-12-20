import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "src/infra/prisma/schema.prisma",
  migrations: {
    path: "src/infra/prisma/migrations",
    seed: "node --env-file=../../.dev.env --import=tsx src/infra/prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});