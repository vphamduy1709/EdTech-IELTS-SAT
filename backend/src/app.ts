import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import {
  createClassroomRouter,
  createClassSessionRouter,
} from "./modules/classroom/classroom.routes.js";
import { originCheck } from "./middleware/originCheck.js";
import { errorHandler } from "./shared/http/error-handler.js";

export function createApp() {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";

  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "4mb" })); // overall-design.md §3.1: body tối đa 4 MiB
  app.use(originCheck);

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "edtech-ielts-backend",
    });
  });

  app.use("/api/v1/auth", createAuthRouter());
  app.use("/api/v1/class-sessions", createClassSessionRouter());
  app.use("/api/v1", createClassroomRouter());

  app.use(errorHandler);

  return app;
}
