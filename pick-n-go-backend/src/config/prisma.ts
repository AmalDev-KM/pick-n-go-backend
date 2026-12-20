import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set in .env");
}

// The app uses Neon's pooled connection (DATABASE_URL).
// Migrations use the direct connection (DIRECT_URL) - see prisma.config.ts.
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  // A new connection to Neon occasionally hangs. By default pg waits forever, so
  // give up after 8 seconds, and keep idle connections for 4 minutes (default: 10
  // seconds) so new ones are rarely needed.
  connectionTimeoutMillis: 8_000,
  idleTimeoutMillis: 4 * 60_000,
  keepAlive: true,
});

export const prisma = new PrismaClient({ adapter });

export const connectDB = async (): Promise<void> => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  console.log("Connected to PostgreSQL database (Prisma)");
};
