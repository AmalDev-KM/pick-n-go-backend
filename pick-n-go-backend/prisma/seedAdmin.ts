import { prisma } from "../src/config/prisma.js";
import { registerSchema } from "../src/modules/auth/validators/auth.validator.js";
import { hashPassword } from "../src/utils/password.js";

/**
 * Creates the first admin from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in
 * .env. Does nothing when an admin already exists, so changing .env later does
 * not change the account.
 */
export const seedAdmin = async (): Promise<string> => {
  const existing = await prisma.user.findFirst({ where: { userType: { name: "admin" } } });
  if (existing) {
    return "already exists, left unchanged";
  }

  const { ADMIN_NAME = "Pick-n-go Admin", ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    return "not created (set ADMIN_EMAIL and ADMIN_PASSWORD in .env)";
  }

  const parsed = registerSchema.safeParse({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (!parsed.success) {
    throw new Error(
      `Invalid admin details in .env: ${parsed.error.issues.map((i) => i.message).join("; ")}`
    );
  }

  const { name, email, password } = parsed.data;
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    throw new Error("ADMIN_EMAIL already belongs to a customer or vendor. Use another email");
  }

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      userType: { connect: { name: "admin" } },
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });
  return `created (${email})`;
};
