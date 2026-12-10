import type { AuthUser } from "../modules/auth/services/token.service.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware on protected routes. */
      user?: AuthUser;
    }
  }
}

export {};
