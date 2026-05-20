#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_DIR = resolve(__dirname, "..", "..", "..");
const OXLINT_BIN = resolve(REPO_DIR, "tools", "oxc", "target", "debug", "oxlint");
const TSGOLINT_BIN = resolve(REPO_DIR, "tools", "tsgolint", "tsgolint");

const args = [
  "--config",
  resolve(REPO_DIR, "pocs", "oxlint", "configs", "oxlint.contract.missing.json"),
  "--tsconfig",
  resolve(REPO_DIR, "pocs", "oxlint", "configs", "tsconfig.contract.missing.json"),
  "--format",
  "default",
  resolve(REPO_DIR, "examples", "contract-value", "src", "contract-discarded.ts"),
];

try {
  const stdout = execFileSync(OXLINT_BIN, args, {
    cwd: REPO_DIR,
    encoding: "utf8",
    env: {
      ...process.env,
      OXLINT_TSGOLINT_PATH: TSGOLINT_BIN,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  process.stdout.write(stdout);
} catch (error) {
  if (error && typeof error === "object" && "stdout" in error) {
    process.stdout.write(typeof error.stdout === "string" ? error.stdout : String(error.stdout ?? ""));
    process.stderr.write(typeof error.stderr === "string" ? error.stderr : String(error.stderr ?? ""));
    process.exit(Number(error.status ?? 0) === 1 ? 0 : Number(error.status ?? 1));
  }
  throw error;
}
