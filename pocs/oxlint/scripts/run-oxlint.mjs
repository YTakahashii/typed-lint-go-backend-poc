#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_DIR = resolve(__dirname, "..", "..", "..");
const OXLINT_BIN = resolve(
  REPO_DIR,
  "tools",
  "oxc",
  "target",
  "debug",
  `oxlint${process.platform === "win32" ? ".exe" : ""}`,
);
const TSGOLINT_BIN = resolve(
  REPO_DIR,
  "tools",
  "tsgolint",
  `tsgolint${process.platform === "win32" ? ".exe" : ""}`,
);

function executeOxlint(args, cwd) {
  try {
    const stdout = execFileSync(OXLINT_BIN, args, {
      cwd,
      encoding: "utf8",
      env: {
        ...process.env,
        OXLINT_TSGOLINT_PATH: TSGOLINT_BIN,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    return { status: 0, stdout, stderr: "" };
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
        stderr: typeof error.stderr === "string" ? error.stderr : String(error.stderr ?? ""),
      };
    }

    throw error;
  }
}

function normalizeDiagnostics(payload) {
  const diagnostics = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.diagnostics)
      ? payload.diagnostics
      : Array.isArray(payload?.files)
        ? payload.files.flatMap((file) => file.diagnostics ?? [])
        : [];

  return diagnostics.map((diagnostic) => {
    const rawRule =
      diagnostic.rule_id ??
      diagnostic.ruleId ??
      diagnostic.rule ??
      diagnostic.code ??
      "";
    const rule = String(rawRule).replace(/^typescript\(([^)]+)\)$/, "typescript/$1");

    return {
      rule,
      message:
        diagnostic.message ??
        diagnostic.labels?.[0]?.message ??
        diagnostic.help ??
        "",
      filePath:
        diagnostic.filename ??
        diagnostic.file_path ??
        diagnostic.filePath ??
        diagnostic.path ??
        "",
      severity: diagnostic.severity ?? "",
    };
  });
}

function parseJsonOutput(stdout) {
  const trimmed = stdout.trim();
  if (trimmed.length === 0) {
    return [];
  }

  const payload = JSON.parse(trimmed);
  return normalizeDiagnostics(payload);
}

export function runOxlintWithConfig(configPath, tsconfigPath, filePath, { cwd = REPO_DIR } = {}) {
  if (!existsSync(OXLINT_BIN)) {
    throw new Error(
      `oxlint binary not found at ${OXLINT_BIN}. Run "pnpm run oxlint:poc:build" first.`,
    );
  }
  if (!existsSync(TSGOLINT_BIN)) {
    throw new Error(
      `tsgolint binary not found at ${TSGOLINT_BIN}. Run "pnpm run oxlint:poc:build" first.`,
    );
  }

  const absoluteConfigPath = isAbsolute(configPath)
    ? configPath
    : resolve(cwd, configPath);
  const absoluteTsconfigPath = isAbsolute(tsconfigPath)
    ? tsconfigPath
    : resolve(cwd, tsconfigPath);
  const absoluteFilePath = isAbsolute(filePath) ? filePath : resolve(cwd, filePath);

  const { status, stdout, stderr } = executeOxlint(
    [
      "--config",
      absoluteConfigPath,
      "--tsconfig",
      absoluteTsconfigPath,
      "--format",
      "json",
      absoluteFilePath,
    ],
    cwd,
  );

  return {
    status,
    diagnostics: parseJsonOutput(stdout),
    stdout,
    stderr,
  };
}

function parseArgs(argv) {
  let configPath = null;
  let tsconfigPath = null;
  let filePath = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "--") {
      continue;
    }

    if (arg === "-h" || arg === "--help") {
      return { help: true, configPath: null, tsconfigPath: null, filePath: null };
    }

    if (arg === "--config" || arg === "--tsconfig" || arg === "--file") {
      const value = argv[i + 1];
      if (!value) {
        throw new Error(`${arg} requires a value`);
      }

      if (arg === "--config") {
        configPath = value;
      } else if (arg === "--tsconfig") {
        tsconfigPath = value;
      } else {
        filePath = value;
      }
      i += 1;
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  if (!configPath || !tsconfigPath || !filePath) {
    throw new Error(
      "Usage: node ./pocs/oxlint/scripts/run-oxlint.mjs --config <path> --tsconfig <path> --file <path>",
    );
  }

  return { help: false, configPath, tsconfigPath, filePath };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const { help, configPath, tsconfigPath, filePath } = parseArgs(process.argv.slice(2));
    if (help) {
      process.stdout.write(
        "Usage: node ./pocs/oxlint/scripts/run-oxlint.mjs --config <path> --tsconfig <path> --file <path>\n",
      );
      process.exit(0);
    }

    const result = runOxlintWithConfig(configPath, tsconfigPath, filePath);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
