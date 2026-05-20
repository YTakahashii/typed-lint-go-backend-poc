# typed-lint-go-backend-poc

Go バックエンドを使う type-aware lint engine に、型情報を使った lint rule を実装するための PoC リポジトリです。

## Rslint PoC

`tools/rslint` は `https://github.com/web-infra-dev/rslint.git` の submodule です。

Baseline:

- checked branch: upstream `main`
- commit: `a657be5bb087b52beca1afffdcd69569832c289c`
- commit subject: `feat: port rule @typescript-eslint/no-unnecessary-type-conversion (#960)`

Rslint 側の変更は `pocs/rslint/patches/` の patch として保持し、build 時に適用します。patch は `no-discarded-contract-value` を Rslint の core rule registry に登録し、Go 実装の type-aware rule として追加します。

この rule は式文を走査し、call expression または awaited call expression の戻り値が contract-like な型であり、代入・return・引数渡しなどで消費されずに捨てられている場合に診断します。`contractTypeNames` は型名による direct 判定、`contractTypes` は file origin / package origin を含む TypeScript-ESLint style の specifier 判定に使います。

詳細は `pocs/rslint/README.md` を参照してください。

## Oxlint PoC

`tools/oxc` は `https://github.com/oxc-project/oxc.git` の submodule です。

Baseline:

- checked tag: `oxlint_v1.66.0`
- commit: `557020642e27b948e46f73754b82bee452a82f32`
- commit subject: `release(apps): oxlint v1.66.0 && oxfmt v0.51.0 (#22528)`

`tools/tsgolint` は `https://github.com/oxc-project/tsgolint.git` の submodule です。

Baseline:

- checked tag: `v0.23.0`
- commit: `0e575fae8407227601f66c1d8d8927a535aea58b`
- commit subject: `chore: add dprint to pnpm allowBuilds (#968)`

Oxlint PoC は Oxc と tsgolint の 2 つの patch で構成されています。Oxc 側 patch は `typescript/no-discarded-contract-value` を Oxlint の rule enum / runner / config schema に登録する CLI 向け shim です。実際の type-aware rule は tsgolint 側 patch に実装され、patched `oxlint` CLI が `OXLINT_TSGOLINT_PATH` 経由で patched `tsgolint` を呼び出します。

これにより、デモでは実際の Oxlint CLI interface と default formatter 出力を見せつつ、custom type-aware logic は tsgolint 側に置く構成になっています。

詳細は `pocs/oxlint/README.md` を参照してください。

## 実装手順

この PoC は次の順序で組み立てています。

1. このリポジトリを初期化し、共通の fixture project を `examples/contract-value` に配置する。
2. upstream の lint engine を submodule として追加し、上記の baseline commit に固定する。
3. Rslint rule を patch として移植し、`no-discarded-contract-value` の registry 登録と Go 実装の type-aware check を追加する。
4. Rslint 用の config と scripts を追加し、patch 適用、local binary build、fixture 実行、期待 diagnostic 数の検証をできるようにする。
5. Oxlint PoC を 2 つの patch として移植する。Oxc 側は CLI/config 登録用 shim、tsgolint 側は type-aware analysis の rule 実装を担当する。
6. Oxlint 用の config と scripts を追加し、patched `tsgolint` と `oxlint` を build して、`OXLINT_TSGOLINT_PATH` 経由で同じ fixture matrix を検証できるようにする。
7. 各 PoC README に、実際の check output と demo error output を記録する。

## Setup

```bash
git submodule update --init tools/rslint tools/oxc tools/tsgolint
pnpm install
```

`pnpm run oxlint:poc:build` は必要になった時点で `tools/tsgolint/typescript-go` を初期化し、tsgolint upstream の TypeScript-go patch を適用します。すべての nested dependency が必要な場合を除き、recursive submodule initialization は避けてください。

## Run

```bash
pnpm run rslint:poc:check
pnpm run rslint:poc:demo:error
pnpm run oxlint:poc:check
pnpm run oxlint:poc:demo:error
```

`check` command は patched local binary を build し、`examples/contract-value` 配下の contract value fixture を検証します。`demo:error` command は JS wrapper の検証結果ではなく、各 lint engine の CLI default formatter 出力を表示します。

## Fixture Coverage

- `contract-discarded.ts`: direct 判定で捨てられた `UsecaseResult`
- `contract-fixed.ts`: return、代入、または引数渡しで消費される値
- `contract-origin-discarded.ts`: file origin が一致する `UsecaseResult`
- `contract-origin-fixed.ts`: 同じ型名だが別 file origin の型
- `contract-package-origin-discarded.ts`: package origin が一致する `UsecaseResult`
- `contract-package-origin-fixed.ts`: 同じ型名だが別 package origin の型

Oxlint の type-aware linting は最寄りの `tsconfig.json` を自動探索します。そのため、`examples/contract-value/src/tsconfig.json` は Oxlint fixture project を、`baseUrl` を含む Rslint fixture config から分離するために置いています。

## License

MIT
