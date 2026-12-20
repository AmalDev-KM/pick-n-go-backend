import { z } from "zod";
import { loginSchema } from "../../auth/validators/auth.validator.js";

export const adminLoginSchema = loginSchema.extend({
  /** false: the cookies are dropped when the browser closes. */
  rememberMe: z.boolean({ error: "rememberMe must be true or false" }).default(true),
});
