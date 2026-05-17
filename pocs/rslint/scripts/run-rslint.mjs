#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_DIR = resolve(__dirname, "..", "..", "..");
const RSLINT_BIN = resolve(
  REPO_DIR,
  "tools",
  "rslint",
  `rslint${process.platform === "win32" ? ".exe" : ""}`,
);

function parseJsonLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line));
}

function normalizeDiagnostics(diagnostics) {
  return diagnostics
    .filter((diagnostic) => diagnostic && typeof diagnostic === "object")
    .map((diagnostic) => ({
      rule: diagnostic.ruleName ?? "",
      message: diagnostic.message ?? "",
      filePath: diagnostic.filePath ?? "",
      severity: diagnostic.severity ?? "",
      line: diagnostic.range?.start?.line ?? null,
      column: diagnostic.range?.start?.column ?? null,
      endLine: diagnostic.range?.end?.line ?? null,
      endColumn: diagnostic.range?.end?.column ?? null,
    }));
}

function executeRslint(args, cwd) {
  try {
    const stdout = execFileSync(RSLINT_BIN, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    return { status: 0, stdout };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "status" in error &&
      "stdout" in error
    ) {
      return {
        status: Number(error.status ?? 1),
        stdout: typeof error.stdout === "string" ? error.stdout : String(error.stdout ?? ""),
      };
    }

    throw error;
  }
}

export function runRslintWithConfig(configPath, { cwd = REPO_DIR } = {}) {
  if (!existsSync(RSLINT_BIN)) {
    throw new Error(
      `rslint binary not found at ${RSLINT_BIN}. Run "pnpm run rslint:poc:build" first.`,
    );
  }

  const absoluteConfigPath = isAbsolute(configPath)
    ? configPath
    : resolve(cwd, configPath);

  const { status, stdout } = executeRslint(
    ["--config", absoluteConfigPath, "--format", "jsonline"],
    cwd,
  );

  const diagnostics = normalizeDiagnostics(parseJsonLines(stdout));

  return {
    status,
    diagnostics,
  };
}

function parseArgs(argv) {
  let configPath = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "--") {
      continue;
    }

    if (arg === "-h" || arg === "--help") {
      return { help: true, configPath: null };
    }

    if (arg === "--config") {
      const value = argv[i + 1];
      if (!value) {
        throw new Error("--config requires a value");
      }

      configPath = isAbsolute(value) ? value : resolve(process.cwd(), value);
      i += 1;
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  if (!configPath) {
    throw new Error("Usage: node ./pocs/rslint/scripts/run-rslint.mjs --config <path>");
  }

  return { help: false, configPath };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const { help, configPath } = parseArgs(process.argv.slice(2));
    if (help) {
      process.stdout.write(
        "Usage: node ./pocs/rslint/scripts/run-rslint.mjs --config <path>\n",
      );
      process.exit(0);
    }

    const result = runRslintWithConfig(configPath);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
