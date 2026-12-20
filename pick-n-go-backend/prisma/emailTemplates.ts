import { readFile } from "node:fs/promises";

const readTemplate = (fileName: string) =>
  readFile(new URL(`./templates/${fileName}`, import.meta.url), "utf8");

/** Email templates kept in the repo. Used by seed.ts and updateTemplates.ts. */
export const loadEmailTemplates = async () => [
  {
    code: "EMAIL_VERIFICATION_OTP",
    subject: "Verify your email - Pick-n-go",
    // Placeholders: {{name}}, {{otp}}, {{expiryMinutes}}, {{email}}, {{year}}
    htmlBody: await readTemplate("emailVerificationOtp.html"),
    textBody: await readTemplate("emailVerificationOtp.txt"),
  },
];
