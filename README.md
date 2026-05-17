# typed-lint-go-backend-poc

PoC repository for implementing a type-aware lint rule in Rslint's Go backend.

The initial PoC focuses only on `no-discarded-contract-value`. It intentionally does not include the React/TanStack Router prefetch PoC from the original working tree.

## Rslint Baseline

`tools/rslint` is a submodule of `https://github.com/web-infra-dev/rslint.git`.

Baseline:

- Branch checked: upstream `main`
- Commit: `a657be5bb087b52beca1afffdcd69569832c289c`
- Commit subject: `feat: port rule @typescript-eslint/no-unnecessary-type-conversion (#960)`

The PoC keeps Rslint changes as a patch in `pocs/rslint/patches/` and applies it during the build.

## Setup

```bash
git submodule update --init --recursive
pnpm install
```

## Run

```bash
pnpm run rslint:poc:check
```

The check builds a patched `tools/rslint/rslint` binary and verifies the contract value fixtures under `examples/contract-value`.

## Fixture Coverage

- `contract-discarded.ts`: direct discarded `UsecaseResult`
- `contract-fixed.ts`: returned, assigned, or consumed value
- `contract-origin-discarded.ts`: matching file-origin `UsecaseResult`
- `contract-origin-fixed.ts`: same type name from a different file
- `contract-package-origin-discarded.ts`: matching package-origin `UsecaseResult`
- `contract-package-origin-fixed.ts`: same type name from a different package
