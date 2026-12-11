/**
 * Seeds master data. Safe to run any number of times:
 * existing rows (including edited email templates) are never overwritten.
 * Usage: npm run db:seed
 */
import { readFile } from "node:fs/promises";
import { prisma } from "../src/config/prisma.js";

const USER_TYPES = ["customer", "vendor", "admin"];

const readTemplate = (fileName: string) =>
  readFile(new URL(`./templates/${fileName}`, import.meta.url), "utf8");

const seed = async () => {
  for (const name of USER_TYPES) {
    await prisma.userType.upsert({ where: { name }, update: {}, create: { name } });
  }

  await prisma.emailTemplate.upsert({
    where: { code: "EMAIL_VERIFICATION_OTP" },
    update: {},
    create: {
      code: "EMAIL_VERIFICATION_OTP",
      subject: "Verify your email - Pick N Go",
      // Placeholders: {{name}}, {{otp}}, {{expiryMinutes}}
      htmlBody: await readTemplate("emailVerificationOtp.html"),
      textBody: await readTemplate("emailVerificationOtp.txt"),
    },
  });

  const userTypes = await prisma.userType.findMany({ orderBy: { id: "asc" } });
  const templates = await prisma.emailTemplate.findMany({ select: { code: true } });
  console.log("Seeded user types:", userTypes.map((t) => `${t.id}:${t.name}`).join(", "));
  console.log("Seeded email templates:", templates.map((t) => t.code).join(", "));
};

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
