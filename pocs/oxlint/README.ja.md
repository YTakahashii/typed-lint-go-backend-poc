# Oxlint PoC

この PoC は、実際の `oxlint` CLI 経由で `typescript/no-discarded-contract-value` を実装します。

実装は 2 つの patched upstream project に分かれています。

- `tools/oxc`: `typescript/no-discarded-contract-value` を `(tsgolint)` rule として登録し、Oxlint config parsing と CLI output が通常どおり動くようにします。
- `tools/tsgolint`: type-aware rule の本体を実装し、diagnostic を Oxlint に返します。

Baseline:

- Oxc/Oxlint: `oxlint_v1.66.0` at `557020642e27b948e46f73754b82bee452a82f32`
- tsgolint: `v0.23.0` at `0e575fae8407227601f66c1d8d8927a535aea58b`

## Patch した実装

Oxc patch は CLI 向け shim です。`typescript/no-discarded-contract-value` を Oxlint の generated rule enum、rule runner wiring、config schema に登録し、通常の Oxlint config から rule を有効化して、実際の Oxlint CLI に表示できるようにします。

tsgolint patch は実際の type-aware rule を実装します。`no-discarded-contract-value` を `cmd/tsgolint` の rule list に追加し、Rslint PoC と同じ discarded-contract-value check を実装します。expression statement を検査し、call または awaited-call の戻り値を type-check して、contract-like な戻り値が無視されている場合に診断します。

実行時には、patched Oxlint binary がこの rule を `(tsgolint)` rule として扱い、`OXLINT_TSGOLINT_PATH` 経由で patched tsgolint binary に type-aware execution を委譲します。そのため、この PoC は通常の Oxlint CLI surface を見せながら、custom type-aware logic を tsgolint 側に置く構成になっています。

rule option は Rslint PoC と揃えています。

- `contractTypeNames` は戻り値の型を symbol name で判定する direct-name check に使います。
- `contractTypes` は戻り値の型を file origin または package origin で判定します。

同じ 6 つの fixture を使って、direct、file-origin、package-origin の discarded value がそれぞれ 1 件だけ診断され、fixed case と `@other/contracts` の package-origin negative case が clean になることを検証します。

Oxc patch で変更している主な upstream file は次のとおりです。

- `crates/oxc_linter/src/rules/typescript/no_discarded_contract_value.rs`: Oxlint rule metadata、default option、JSON config schema、`(tsgolint)` backend marker を定義します。
- `crates/oxc_linter/src/rules.rs`: 新しい TypeScript rule module を公開します。
- `crates/oxc_linter/src/generated/rules_enum.rs`: rule を Oxlint の generated rule enum、name、category、docs metadata、config handling に組み込みます。
- `crates/oxc_linter/src/generated/rule_runner_impls.rs`: 登録した rule の rule runner metadata を追加します。

tsgolint patch で変更している主な upstream file は次のとおりです。

- `cmd/tsgolint/main.go`: `no-discarded-contract-value` を tsgolint の rule list に登録します。
- `internal/rules/no_discarded_contract_value/options.go`: Oxlint config から渡される rule option を定義します。
- `internal/rules/no_discarded_contract_value/no_discarded_contract_value.go`: type-aware analysis の本体です。expression statement、awaited call、direct-name 判定、file-origin / package-origin 判定、import alias fallback check を実装します。
- `go.work.sum`: patched tsgolint workspace に必要な dependency checksum update を記録します。

## Commands

```bash
pnpm run oxlint:poc:patches
pnpm run oxlint:poc:build
pnpm run oxlint:poc:check
pnpm run oxlint:poc:demo:error
```

`oxlint:poc:build` は `tools/tsgolint/tsgolint` と `tools/oxc/target/debug/oxlint` を build します。runtime script は `OXLINT_TSGOLINT_PATH` を patched tsgolint binary に向けます。

## Coverage

`check-fixtures.mjs` は Rslint PoC と同じ 6 case を検証します。

- direct discarded/fixed
- file-origin discarded/fixed
- package-origin discarded/fixed

Oxlint type-aware linting は CLI の `--tsconfig` override を無視し、lint 対象 file から `tsconfig.json` を自動探索します。そのため、fixture-local な `examples/contract-value/src/tsconfig.json` は Oxlint PoC setup の一部です。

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

`pnpm run oxlint:poc:demo:error` は patched Oxlint CLI を直接実行します。elapsed time と thread count は実行環境によって変わります。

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
