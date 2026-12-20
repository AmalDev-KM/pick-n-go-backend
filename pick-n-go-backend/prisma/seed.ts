/**
 * Seeds master data. Safe to run any number of times:
 * existing rows (including edited email templates and the admin) are never overwritten.
 * Usage: npm run db:seed
 */
import { prisma } from "../src/config/prisma.js";
import { loadEmailTemplates } from "./emailTemplates.js";
import { seedAdmin } from "./seedAdmin.js";

const USER_TYPES = ["customer", "vendor", "admin"];

const seed = async () => {
  for (const name of USER_TYPES) {
    await prisma.userType.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const template of await loadEmailTemplates()) {
    await prisma.emailTemplate.upsert({
      where: { code: template.code },
      update: {},
      create: template,
    });
  }

  const adminResult = await seedAdmin();

  const userTypes = await prisma.userType.findMany({ orderBy: { id: "asc" } });
  const templates = await prisma.emailTemplate.findMany({ select: { code: true } });
  console.log("Seeded user types:", userTypes.map((t) => `${t.id}:${t.name}`).join(", "));
  console.log("Seeded email templates:", templates.map((t) => t.code).join(", "));
  console.log("Admin account:", adminResult);
};

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
