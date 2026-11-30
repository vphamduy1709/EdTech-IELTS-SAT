import { createContext } from "react";
import type { AuthUser } from "./auth.api.ts";

export interface AuthContextValue {
  user: AuthUser | null;
  setSession: (user: AuthUser) => void;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
