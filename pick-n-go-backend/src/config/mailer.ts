import nodemailer from "nodemailer";

const port = Number(process.env.SMTP_PORT ?? 465);

export const mailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "smtp.gmail.com",
  port,
  secure: port === 465, // SSL on 465, STARTTLS on 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const mailFrom = () =>
  `"${process.env.MAIL_FROM_NAME ?? "Pick N Go"}" <${process.env.SMTP_USER}>`;

/** Checks the SMTP login. Logs a warning instead of failing startup. */
export const verifyMailer = async (): Promise<void> => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn("SMTP_USER / SMTP_PASS not set in .env - emails cannot be sent");
    return;
  }
  try {
    await mailTransporter.verify();
    console.log("SMTP server is ready to send emails");
  } catch (error) {
    console.warn("SMTP verification failed - emails may not be sent:", error);
  }
};
