#!/usr/bin/env node

import { resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { runOxlintWithConfig } from "./run-oxlint.mjs";

const CONTRACT_RULE_NAME = "typescript/no-discarded-contract-value";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_DIR = resolve(__dirname, "..", "..", "..");
const CONFIG_DIR = resolve(REPO_DIR, "pocs", "oxlint", "configs");
const SOURCE_DIR = resolve(REPO_DIR, "examples", "contract-value", "src");

const fixtureCases = [
  {
    label: "contract-discarded.ts",
    file: "contract-discarded.ts",
    config: "oxlint.contract.missing.json",
    tsconfig: "tsconfig.contract.missing.json",
    expectedStatus: 1,
    expectedDiagnostics: 1,
  },
  {
    label: "contract-fixed.ts",
    file: "contract-fixed.ts",
    config: "oxlint.contract.fixed.json",
    tsconfig: "tsconfig.contract.fixed.json",
    expectedStatus: 0,
    expectedDiagnostics: 0,
  },
  {
    label: "contract-origin-discarded.ts",
    file: "contract-origin-discarded.ts",
    config: "oxlint.contract.origin.missing.json",
    tsconfig: "tsconfig.contract.origin.missing.json",
    expectedStatus: 1,
    expectedDiagnostics: 1,
  },
  {
    label: "contract-origin-fixed.ts",
    file: "contract-origin-fixed.ts",
    config: "oxlint.contract.origin.fixed.json",
    tsconfig: "tsconfig.contract.origin.fixed.json",
    expectedStatus: 0,
    expectedDiagnostics: 0,
  },
  {
    label: "contract-package-origin-discarded.ts",
    file: "contract-package-origin-discarded.ts",
    config: "oxlint.contract.package.missing.json",
    tsconfig: "tsconfig.contract.package.missing.json",
    expectedStatus: 1,
    expectedDiagnostics: 1,
  },
  {
    label: "contract-package-origin-fixed.ts",
    file: "contract-package-origin-fixed.ts",
    config: "oxlint.contract.package.fixed.json",
    tsconfig: "tsconfig.contract.package.fixed.json",
    expectedStatus: 0,
    expectedDiagnostics: 0,
  },
];

function onlyRuleDiagnostics(diagnostics, ruleName) {
  return diagnostics.filter((diagnostic) => diagnostic.rule === ruleName);
}

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

try {
  for (const fixture of fixtureCases) {
    const result = runOxlintWithConfig(
      resolve(CONFIG_DIR, fixture.config),
      resolve(CONFIG_DIR, fixture.tsconfig),
      resolve(SOURCE_DIR, fixture.file),
    );
    const diagnostics = onlyRuleDiagnostics(result.diagnostics, CONTRACT_RULE_NAME);

    assertCondition(
      result.status === fixture.expectedStatus,
      `Expected ${fixture.label} status to be ${fixture.expectedStatus}, got ${result.status}: ${result.stdout || result.stderr}`,
    );

    assertCondition(
      diagnostics.length === fixture.expectedDiagnostics,
      `Expected ${fixture.expectedDiagnostics} ${CONTRACT_RULE_NAME} diagnostics for ${fixture.label}, got ${diagnostics.length}: ${result.stdout || result.stderr}`,
    );

    process.stdout.write(
      `[ok] ${fixture.label} -> diagnostic x${fixture.expectedDiagnostics}\n`,
    );
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
