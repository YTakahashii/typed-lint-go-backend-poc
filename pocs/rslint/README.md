# Rslint PoC

This PoC applies `pocs/rslint/patches/0001-no-discarded-contract-value.patch` to the Rslint submodule and builds a local binary.

```bash
pnpm run rslint:poc:patches
pnpm run rslint:poc:build
pnpm run rslint:poc:check
```

`contractTypeNames` checks a type by symbol name. `contractTypes` checks a type by TypeScript-ESLint style type/value specifiers, including file and package origin.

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
