import path from "node:path";
import { defineConfig } from "vitest/config";

const dbFile = path.resolve(__dirname, "prisma/test.db");
const databaseUrl = `file:${dbFile}?connection_limit=1`;

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "node",
    fileParallelism: false,
    maxWorkers: 1,
    hookTimeout: 30000,
    testTimeout: 30000,
    env: {
      DATABASE_URL: databaseUrl,
      APP_MODE: "mock",
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "test-password-test-password",
      ADMIN_SESSION_SECRET: "test-session-secret-test-session-secret",
      BOOKING_LINK_SECRET: "test-booking-secret-test-booking-secret",
      CRON_SECRET: "test-cron-secret",
      BASE_URL: "http://localhost:3000",
    },
    globalSetup: "./tests/global-setup.ts",
  },
});
