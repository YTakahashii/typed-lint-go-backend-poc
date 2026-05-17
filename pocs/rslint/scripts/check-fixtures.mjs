#!/usr/bin/env node

import { resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { runRslintWithConfig } from "./run-rslint.mjs";

const CONTRACT_RULE_NAME = "no-discarded-contract-value";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_DIR = resolve(__dirname, "..", "..", "..");
const CONFIG_DIR = resolve(REPO_DIR, "pocs", "rslint", "configs");

const fixtureCases = [
  {
    label: "contract-discarded.ts",
    config: "rslint.contract.missing.json",
    expectedStatus: 1,
    expectedDiagnostics: 1,
  },
  {
    label: "contract-fixed.ts",
    config: "rslint.contract.fixed.json",
    expectedStatus: 0,
    expectedDiagnostics: 0,
  },
  {
    label: "contract-origin-discarded.ts",
    config: "rslint.contract.origin.missing.json",
    expectedStatus: 1,
    expectedDiagnostics: 1,
  },
  {
    label: "contract-origin-fixed.ts",
    config: "rslint.contract.origin.fixed.json",
    expectedStatus: 0,
    expectedDiagnostics: 0,
  },
  {
    label: "contract-package-origin-discarded.ts",
    config: "rslint.contract.package.missing.json",
    expectedStatus: 1,
    expectedDiagnostics: 1,
  },
  {
    label: "contract-package-origin-fixed.ts",
    config: "rslint.contract.package.fixed.json",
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
    const result = runRslintWithConfig(resolve(CONFIG_DIR, fixture.config));
    const diagnostics = onlyRuleDiagnostics(result.diagnostics, CONTRACT_RULE_NAME);

    assertCondition(
      result.status === fixture.expectedStatus,
      `Expected ${fixture.label} status to be ${fixture.expectedStatus}, got ${result.status}: ${JSON.stringify(result.diagnostics, null, 2)}`,
    );

    assertCondition(
      diagnostics.length === fixture.expectedDiagnostics,
      `Expected ${fixture.expectedDiagnostics} ${CONTRACT_RULE_NAME} diagnostics for ${fixture.label}, got ${diagnostics.length}: ${JSON.stringify(diagnostics, null, 2)}`,
    );

    process.stdout.write(
      `[ok] ${fixture.label} -> diagnostic x${fixture.expectedDiagnostics}\n`,
    );
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
