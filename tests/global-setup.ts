import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const databaseUrl = `file:${path.resolve("prisma/test.db")}?connection_limit=1`;

export default function setup() {
  const file = path.resolve("prisma/test.db");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const target = `${file}${suffix}`;
    if (fs.existsSync(target)) fs.rmSync(target);
  }
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}

export { databaseUrl };
