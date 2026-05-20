# Oxlint PoC

This PoC implements `typescript/no-discarded-contract-value` through the real `oxlint` CLI.

The implementation is split across two patched upstream projects:

- `tools/oxc`: registers `typescript/no-discarded-contract-value` as a `(tsgolint)` rule so Oxlint config parsing and CLI output work normally.
- `tools/tsgolint`: implements the type-aware rule and reports diagnostics back to Oxlint.

Baseline:

- Oxc/Oxlint: `oxlint_v1.66.0` at `557020642e27b948e46f73754b82bee452a82f32`
- tsgolint: `v0.23.0` at `0e575fae8407227601f66c1d8d8927a535aea58b`

## Patched Implementation

The Oxc patch is a CLI-facing shim. It registers `typescript/no-discarded-contract-value` in Oxlint's generated rule enum, rule runner wiring, and config schema so the rule can be enabled from a normal Oxlint config and displayed by the real Oxlint CLI.

The tsgolint patch contains the actual type-aware rule. It adds `no-discarded-contract-value` to `cmd/tsgolint`'s rule list and implements the same discarded-contract-value check as the Rslint PoC: expression statements are inspected, call or awaited-call results are type-checked, and contract-like return values are reported when they are ignored.

At runtime the patched Oxlint binary sees this as a `(tsgolint)` rule and delegates type-aware execution to the patched tsgolint binary through `OXLINT_TSGOLINT_PATH`. The PoC therefore demonstrates the normal Oxlint CLI surface while keeping the custom type-aware logic in tsgolint.

The rule options mirror the Rslint PoC:

- `contractTypeNames` matches returned types by symbol name for direct-name checks.
- `contractTypes` matches returned types by file origin or package origin.

The same six fixtures are used to verify that direct, file-origin, and package-origin discarded values report exactly once, while the fixed cases and the `@other/contracts` package-origin negative case stay clean.

The Oxc patch changes these main upstream files:

- `crates/oxc_linter/src/rules/typescript/no_discarded_contract_value.rs`: declares the Oxlint rule metadata, default options, JSON config schema, and `(tsgolint)` backend marker.
- `crates/oxc_linter/src/rules.rs`: exposes the new TypeScript rule module.
- `crates/oxc_linter/src/generated/rules_enum.rs`: wires the rule into Oxlint's generated rule enum, names, categories, docs metadata, and config handling.
- `crates/oxc_linter/src/generated/rule_runner_impls.rs`: adds rule runner metadata for the registered rule.

The tsgolint patch changes these main upstream files:

- `cmd/tsgolint/main.go`: registers `no-discarded-contract-value` in tsgolint's rule list.
- `internal/rules/no_discarded_contract_value/options.go`: defines the rule options accepted from Oxlint config.
- `internal/rules/no_discarded_contract_value/no_discarded_contract_value.go`: implements the type-aware analysis, including expression statement handling, awaited calls, direct-name matching, file-origin / package-origin matching, and import-alias fallback checks.
- `go.work.sum`: records the dependency checksum updates needed by the patched tsgolint workspace.

## Commands

```bash
pnpm run oxlint:poc:patches
pnpm run oxlint:poc:build
pnpm run oxlint:poc:check
pnpm run oxlint:poc:demo:error
```

`oxlint:poc:build` builds `tools/tsgolint/tsgolint` and `tools/oxc/target/debug/oxlint`. Runtime scripts set `OXLINT_TSGOLINT_PATH` to the patched tsgolint binary.

## Coverage

`check-fixtures.mjs` verifies the same six cases as the Rslint PoC:

- direct discarded/fixed
- file-origin discarded/fixed
- package-origin discarded/fixed

Oxlint type-aware linting ignores the CLI `--tsconfig` override and auto-discovers `tsconfig.json` from each linted file. The fixture-local `examples/contract-value/src/tsconfig.json` is therefore part of the Oxlint PoC setup.

## Result

### Fixture Check

```text
[ok] contract-discarded.ts -> diagnostic x1
[ok] contract-fixed.ts -> diagnostic x0
[ok] contract-origin-discarded.ts -> diagnostic x1
[ok] contract-origin-fixed.ts -> diagnostic x0
[ok] contract-package-origin-discarded.ts -> diagnostic x1
[ok] contract-package-origin-fixed.ts -> diagnostic x0
```

### Demo Error Output

`pnpm run oxlint:poc:demo:error` runs the patched Oxlint CLI directly. The elapsed time and thread count can vary by machine.

```text
  x typescript(no-discarded-contract-value): returned contract value must be handled
    ,-[examples/contract-value/src/contract-discarded.ts:9:3]
  8 |   await cancelOrderVoid(id);
  9 |   await cancelOrder(id);
    :   ^^^^^^^^^^^^^^^^^^^^^^
 10 | }
    `----

Found 0 warnings and 1 error.
Finished in 400ms on 1 file with 85 rules using 10 threads.
```
