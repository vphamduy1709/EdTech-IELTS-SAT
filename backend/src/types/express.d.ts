import type { AuthUser } from "../modules/auth/auth.types.js";

// Gắn vào Request bởi middleware authenticate (BR-AUTH-07: kiểm tra ở server).
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
