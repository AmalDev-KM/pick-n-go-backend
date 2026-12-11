import { Router } from "express";
import { authenticate } from "../../../middlewares/authenticate.js";
import { validateBody } from "../../../middlewares/validate.js";
import {
  login,
  logout,
  me,
  refreshToken,
  register,
  resendOtp,
  verifyEmailHandler,
} from "../controllers/auth.controller.js";
import {
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resendOtpSchema,
  verifyEmailSchema,
} from "../validators/auth.validator.js";

// Express 5 forwards errors from async handlers to the error handler automatically.
export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), register);
authRouter.post("/verify-email", validateBody(verifyEmailSchema), verifyEmailHandler);
authRouter.post("/resend-otp", validateBody(resendOtpSchema), resendOtp);
authRouter.post("/login", validateBody(loginSchema), login);
authRouter.post("/refresh-token", validateBody(refreshTokenSchema), refreshToken);
authRouter.post("/logout", validateBody(refreshTokenSchema), logout);

// Protected
authRouter.get("/me", authenticate, me);
