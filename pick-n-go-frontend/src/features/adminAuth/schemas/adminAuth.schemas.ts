import { z } from "zod";
import { loginSchema } from "../../auth/schemas/auth.schemas";

export const adminLoginSchema = loginSchema.extend({ rememberMe: z.boolean() });

export type AdminLoginValues = z.infer<typeof adminLoginSchema>;
