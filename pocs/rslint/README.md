# Rslint PoC

This PoC applies `pocs/rslint/patches/0001-no-discarded-contract-value.patch` to the Rslint submodule and builds a local binary.

```bash
pnpm run rslint:poc:patches
pnpm run rslint:poc:build
pnpm run rslint:poc:check
```

`contractTypeNames` checks a type by symbol name. `contractTypes` checks a type by TypeScript-ESLint style type/value specifiers, including file and package origin.
