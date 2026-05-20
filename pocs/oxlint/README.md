# Oxlint PoC

This PoC implements `typescript/no-discarded-contract-value` through the real `oxlint` CLI.

The implementation is split across two patched upstream projects:

- `tools/oxc`: registers `typescript/no-discarded-contract-value` as a `(tsgolint)` rule so Oxlint config parsing and CLI output work normally.
- `tools/tsgolint`: implements the type-aware rule and reports diagnostics back to Oxlint.

Baseline:

- Oxc/Oxlint: `oxlint_v1.66.0` at `557020642e27b948e46f73754b82bee452a82f32`
- tsgolint: `v0.23.0` at `0e575fae8407227601f66c1d8d8927a535aea58b`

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
