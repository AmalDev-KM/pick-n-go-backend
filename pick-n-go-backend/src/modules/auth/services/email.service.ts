import { resolve } from "node:path";
import { mailFrom, mailTransporter } from "../../../config/mailer.js";
import { prisma } from "../../../config/prisma.js";
import { renderTemplate, type TemplateVariables } from "../../../utils/templateRenderer.js";

/** Template codes stored in the email_templates table. */
export const EmailTemplateCode = {
  EMAIL_VERIFICATION_OTP: "EMAIL_VERIFICATION_OTP",
} as const;

export type EmailTemplateCode = (typeof EmailTemplateCode)[keyof typeof EmailTemplateCode];

/** Logo shown in emails. Templates use it with <img src="cid:pick-n-go-logo">. */
const LOGO_ATTACHMENT = {
  filename: "pick-n-go-logo.png",
  // From the folder the app runs in. Netlify merges the code into one file, so a path
  // relative to this file would not work there.
  path: resolve("assets/email/pick-n-go-logo.png"),
  cid: "pick-n-go-logo",
  contentDisposition: "inline" as const,
};

/**
 * Fetches an active template from the database, fills in its placeholders
 * and sends it through the configured SMTP provider.
 */
export const sendTemplatedEmail = async (params: {
  to: string;
  templateCode: EmailTemplateCode;
  variables: TemplateVariables;
}): Promise<void> => {
  const template = await prisma.emailTemplate.findFirst({
    where: { code: params.templateCode, isActive: true },
  });
  if (!template) {
    throw new Error(`Active email template "${params.templateCode}" not found`);
  }

  await mailTransporter.sendMail({
    from: mailFrom(),
    to: params.to,
    subject: renderTemplate(template.subject, params.variables, { escape: false }),
    html: renderTemplate(template.htmlBody, params.variables, { escape: true }),
    text: renderTemplate(template.textBody, params.variables, { escape: false }),
    attachments: template.htmlBody.includes(`cid:${LOGO_ATTACHMENT.cid}`) ? [LOGO_ATTACHMENT] : [],
  });
};
