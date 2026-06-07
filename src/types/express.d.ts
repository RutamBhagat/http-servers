import type { AuthContext } from "../middleware/authMiddleware.js";

declare global {
  namespace Express {
    interface Locals {
      auth?: AuthContext;
    }
  }
}

export {};
