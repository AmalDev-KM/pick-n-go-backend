import { Router } from "express";
import { authenticateAdmin } from "../../../middlewares/authenticate.js";
import { validateBody } from "../../../middlewares/validate.js";
import { refreshTokenSchema } from "../../auth/validators/auth.validator.js";
import {
  adminLogin,
  adminLogout,
  adminMe,
  adminRefreshToken,
} from "../controllers/adminAuth.controller.js";
import { adminLoginSchema } from "../validators/adminAuth.validator.js";

export const adminAuthRouter = Router();

adminAuthRouter.post("/login", validateBody(adminLoginSchema), adminLogin);
adminAuthRouter.post("/refresh-token", validateBody(refreshTokenSchema), adminRefreshToken);
adminAuthRouter.post("/logout", validateBody(refreshTokenSchema), adminLogout);

// Protected
adminAuthRouter.get("/me", authenticateAdmin, adminMe);
