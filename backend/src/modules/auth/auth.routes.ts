import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody } from "../../shared/http/validate.js";
import { loginHandler, logoutHandler, registerHandler } from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.schema.js";

// Cache-Control: no-store được đặt chung cho mọi /api trong app.ts (API contract v1.1 §2).
export function createAuthRouter(): Router {
  const router = Router();

  router.post("/register", validateBody(registerSchema), registerHandler); // API-01
  router.post("/login", validateBody(loginSchema), loginHandler); // API-02
  router.post("/logout", authenticate, logoutHandler); // API-03

  return router;
}
