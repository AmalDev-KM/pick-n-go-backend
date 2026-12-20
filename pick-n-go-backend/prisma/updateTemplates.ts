/**
 * Overwrites the email templates in the database with the versions in
 * prisma/templates/. Edits made directly in the database are lost.
 * Usage: npm run db:update-templates
 */
import { prisma } from "../src/config/prisma.js";
import { loadEmailTemplates } from "./emailTemplates.js";

const updateTemplates = async () => {
  for (const { code, ...content } of await loadEmailTemplates()) {
    await prisma.emailTemplate.upsert({
      where: { code },
      update: content,
      create: { code, ...content },
    });
    console.log(`Updated email template: ${code}`);
  }
};

updateTemplates()
  .catch((error) => {
    console.error("Updating email templates failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
