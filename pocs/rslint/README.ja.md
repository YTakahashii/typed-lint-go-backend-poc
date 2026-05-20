# Rslint PoC

この PoC は `pocs/rslint/patches/0001-no-discarded-contract-value.patch` を Rslint submodule に適用し、local binary を build します。

## Patch した実装

この patch は `no-discarded-contract-value` を Rslint の core rule として追加し、upstream の rule registry に登録します。rule は Go で実装されており、TypeScript の型情報を必要とします。

rule は expression statement を走査し、call expression または awaited call expression が contract-like な戻り値を返すにもかかわらず、その値が代入・return・引数渡しなどで消費されずに捨てられている場合に診断します。判定前に `void` wrapper と parentheses は取り除かれます。

contract value の検出方法は 2 種類あります。

- `contractTypeNames` は戻り値の型を symbol name で判定します。`UsecaseResult`、`Result`、`Observable` などの direct-name 判定に使います。
- `contractTypes` は TypeScript-ESLint style の type/value specifier で戻り値の型を判定します。file-origin と package-origin の判定を含みます。

`@acme/contracts` と `@other/contracts` の fixture declaration は、package-origin 判定を自己完結させるために含めています。`@acme/contracts` は positive な package-origin case、`@other/contracts` は別 package の同名型を誤検知しないことを確認する negative case です。

patch 内で変更している主な upstream file は次のとおりです。

- `internal/config/config.go`: `no-discarded-contract-value` を core rule registry に登録します。
- `internal/rules/no_discarded_contract_value/no_discarded_contract_value.go`: rule 本体です。expression statement、awaited call、型名判定、file-origin / package-origin 判定を実装します。
- `internal/rules/no_discarded_contract_value/no_discarded_contract_value_test.go`: direct / file-origin / package-origin の検証 case を追加します。
- `internal/plugins/typescript/rules/fixtures/...`: origin 判定に使う local file fixture と `node_modules/@acme/contracts` / `@other/contracts` の package fixture を追加します。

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

`pnpm run rslint:poc:demo:error` は、discarded-contract fixture に対して patched Rslint CLI を実行します。JSON config deprecation warning は、この PoC config では想定される出力です。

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
