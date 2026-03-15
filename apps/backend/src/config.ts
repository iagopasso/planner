import path from "node:path";
import { mkdirSync } from "node:fs";

const dataDir = path.resolve(__dirname, "..", "data");

mkdirSync(dataDir, { recursive: true });

export const config = {
  port: Number(process.env.PORT ?? 3001),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:3000",
  sessionCookieName: "planner_session",
  dbPath: process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace("sqlite://", "")
    : path.join(dataDir, "planner.sqlite"),
  sessionTtlDays: 30,
  passwordResetTtlMinutes: 30
};
