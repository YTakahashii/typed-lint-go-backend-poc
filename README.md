# typed-lint-go-backend-poc

PoC repository for implementing a type-aware lint rule in Go-backed lint engines.

## Rslint Baseline

`tools/rslint` is a submodule of `https://github.com/web-infra-dev/rslint.git`.

Baseline:

- Branch checked: upstream `main`
- Commit: `a657be5bb087b52beca1afffdcd69569832c289c`
- Commit subject: `feat: port rule @typescript-eslint/no-unnecessary-type-conversion (#960)`

The PoC keeps Rslint changes as a patch in `pocs/rslint/patches/` and applies it during the build.

## Oxlint Baseline

`tools/oxc` is a submodule of `https://github.com/oxc-project/oxc.git`.

Baseline:

- Tag checked: `oxlint_v1.66.0`
- Commit: `557020642e27b948e46f73754b82bee452a82f32`
- Commit subject: `release(apps): oxlint v1.66.0 && oxfmt v0.51.0 (#22528)`

`tools/tsgolint` is a submodule of `https://github.com/oxc-project/tsgolint.git`.

Baseline:

- Tag checked: `v0.23.0`
- Commit: `0e575fae8407227601f66c1d8d8927a535aea58b`
- Commit subject: `chore: add dprint to pnpm allowBuilds (#968)`

The Oxlint PoC keeps Oxc and tsgolint changes as patches in `pocs/oxlint/patches/`. The patched `oxlint` CLI calls the patched `tsgolint` binary through `OXLINT_TSGOLINT_PATH`.

## Implementation Steps

The PoC was assembled in this order:

1. Initialize this repository with the shared fixture project under `examples/contract-value`.
2. Add upstream lint engines as submodules and pin them to the baseline commits listed above.
3. Port the Rslint rule as a patch that registers `no-discarded-contract-value` and implements the type-aware check in Go.
4. Add Rslint configs and scripts that apply the patch, build the local binary, run individual fixtures, and verify the expected diagnostic counts.
5. Port the Oxlint PoC as two patches: an Oxc shim for CLI/config registration and a tsgolint rule implementation for the type-aware analysis.
6. Add Oxlint configs and scripts that build patched `tsgolint` and `oxlint`, pass `OXLINT_TSGOLINT_PATH`, and verify the same fixture matrix.
7. Record the actual check output and demo error output in the PoC README files.

## Setup

```bash
git submodule update --init tools/rslint tools/oxc tools/tsgolint
pnpm install
```

`pnpm run oxlint:poc:build` initializes `tools/tsgolint/typescript-go` on demand and applies tsgolint's upstream TypeScript-go patches. Avoid recursive submodule initialization unless you explicitly need every nested dependency.

## Run

```bash
pnpm run rslint:poc:check
pnpm run oxlint:poc:check
pnpm run oxlint:poc:demo:error
```

The checks build patched local binaries and verify the contract value fixtures under `examples/contract-value`. The Oxlint demo command prints the actual `oxlint` CLI default formatter output for a failing case.

## Fixture Coverage

- `contract-discarded.ts`: direct discarded `UsecaseResult`
- `contract-fixed.ts`: returned, assigned, or consumed value
- `contract-origin-discarded.ts`: matching file-origin `UsecaseResult`
- `contract-origin-fixed.ts`: same type name from a different file
- `contract-package-origin-discarded.ts`: matching package-origin `UsecaseResult`
- `contract-package-origin-fixed.ts`: same type name from a different package

Oxlint type-aware linting auto-discovers the nearest `tsconfig.json`; `examples/contract-value/src/tsconfig.json` exists to keep the Oxlint fixture project separate from the Rslint fixture config that still contains `baseUrl`.
