import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody } from "../../shared/http/validate.js";
import { loginHandler, logoutHandler, registerHandler } from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.schema.js";

export function createAuthRouter(): Router {
  const router = Router();

  // Auth không được cache (overall-design.md §3.1).
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  router.post("/register", validateBody(registerSchema), registerHandler); // API-01
  router.post("/login", validateBody(loginSchema), loginHandler); // API-02
  router.post("/logout", authenticate, logoutHandler); // API-03

  return router;
}
