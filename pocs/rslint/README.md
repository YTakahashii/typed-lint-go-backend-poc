# Rslint PoC

This PoC applies `pocs/rslint/patches/0001-no-discarded-contract-value.patch` to the Rslint submodule and builds a local binary.

## Patched Implementation

The patch adds `no-discarded-contract-value` as a core Rslint rule and registers it in the upstream rule registry. The rule is implemented in Go and requires TypeScript type information.

The rule visits expression statements and reports when a call expression, or an awaited call expression, produces a contract-like return value that is not assigned, returned, passed onward, or otherwise consumed. `void` wrappers and parentheses are unwrapped before checking the expression.

Contract value detection is configurable in two ways:

- `contractTypeNames` matches returned types by symbol name. This is the direct-name path used for names such as `UsecaseResult`, `Result`, and `Observable`.
- `contractTypes` matches returned types by TypeScript-ESLint style type/value specifiers, including file-origin and package-origin checks.

The fixture declarations under `@acme/contracts` and `@other/contracts` are included only to make package-origin matching self-contained. `@acme/contracts` is the positive package-origin case, while `@other/contracts` verifies that same-name types from a different package are not reported.

The patch changes these main upstream files:

- `internal/config/config.go`: registers `no-discarded-contract-value` in the core rule registry.
- `internal/rules/no_discarded_contract_value/no_discarded_contract_value.go`: implements the rule body, including expression statement handling, awaited calls, type-name matching, and file-origin / package-origin matching.
- `internal/rules/no_discarded_contract_value/no_discarded_contract_value_test.go`: adds direct, file-origin, and package-origin test cases.
- `internal/plugins/typescript/rules/fixtures/...`: adds local file fixtures and `node_modules/@acme/contracts` / `@other/contracts` package fixtures for origin matching.

## Commands

```bash
pnpm run rslint:poc:patches
pnpm run rslint:poc:build
pnpm run rslint:poc:check
```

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

`pnpm run rslint:poc:demo:error` runs the patched Rslint CLI against the discarded-contract fixture. The JSON config deprecation warning is expected for this PoC config.

```text
[rslint] Warning: JSON configuration is deprecated and will be removed in a future version.
[rslint] Please migrate to a JS/TS config. Run `rslint --init` to generate a new config file.


  no-discarded-contract-value  — [error] returned contract value must be handled
  ╭─┴──────────( ../../../examples/contract-value/src/contract-discarded.ts:9:3 )─────
  │  8 │    await cancelOrderVoid(id);
  │  9 │    await cancelOrder(id);
  │ 10 │  }
  ╰────────────────────────────────

Found 1 error and 0 warnings (linted 1 file with 114 rules in 30ms using 10 threads)
```
