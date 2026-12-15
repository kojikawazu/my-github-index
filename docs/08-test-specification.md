# 08. テスト仕様書（Test Specification）

テスト戦略・テストケース・カバレッジ目標を定義する。

## テスト戦略

本プロジェクトはビルド時に GitHub API からデータを取得し、静的 HTML を生成するだけの構成。ロジックは `front/src/lib/` に集約されているため、**ユニットテストを主軸**とする。

| レベル | 対象 | 方針 |
|--------|------|------|
| ユニット（自動） | `front/src/lib/*.ts` の純粋ロジック・データ整形 | Vitest で網羅。外部 I/O（`fetch`）のみスタブし、ビジネスロジックはモックしない |
| 型チェック（自動） | `.astro` / `.ts` 全体 | `npm run check`（`astro check`）でエラー 0 件を維持 |
| ビルド（自動） | サイト全体 | `npm run build` の成功 = 実 API との結合確認を兼ねる |
| 成果物検証（自動） | `front/dist/index.html` | `npm run test:dist`（ビルド後に実行）。CSP 出力とポリシー違反がないこと、OGP / canonical が正しいこと、フッターの表示が崩れていないことを確認 |
| 表示確認（手動） | 公開ページ | デプロイ後に PC・モバイルで目視確認 |

- `.astro` コンポーネントは表示のみでロジックを持たないため、ユニットテストの対象外とする。
- E2E テストは、ページ 1 枚の静的サイトでは費用対効果が低いため導入しない。

## テストケース

分類の定義は `.claude/rules/testing.md` に従う（正常系 / 準正常系 / 異常系）。

### `pickCategory()`（`front/src/lib/categories.test.ts`）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-01 | 正常系 | 定義済み topic が 1 つ一致 | そのカテゴリ |
| T-02 | 正常系 | 複数一致（`game` / `ai` / `personal-project`） | 定義順で先の `personal-project` |
| T-03 | 正常系 | `other` を明示 | `other` |
| T-04 | 準正常系 | topics が空 | `added` |
| T-05 | 準正常系 | 定義外の topic のみ | `added` |
| T-06 | 準正常系 | `added` topic + `game` | `game`（`added` は走査対象外） |
| T-07 | 準正常系 | 大文字の `AI` | `added`（大文字小文字を区別） |

### `groupByCategory()`（`front/src/lib/github.test.ts`）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-08 | 正常系 | 複数カテゴリのリポ | `CATEGORIES` の定義順でグループ化 |
| T-09 | 準正常系 | リポ 0 件のカテゴリがある | そのカテゴリは結果に含めない |
| T-10 | 準正常系 | 入力が空 | `[]` |

### `getDisplayRepos()`（`front/src/lib/github.test.ts`、`fetch` をスタブ）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-11 | 正常系 | 通常のレスポンス | name / description / url / category の 4 フィールドに整形 |
| T-12 | 正常系 | 1 ページ目が 100 件ちょうど | 2 ページ目も取得し結合 |
| T-13 | 準正常系 | fork / archived を含む | 除外される |
| T-14 | 準正常系 | `description: null` | `""` に変換 |
| T-15 | 準正常系 | `topics` が欠落 | `added` に分類 |
| T-16 | 準正常系 | `GITHUB_TOKEN` の有無 | ある時だけ `Authorization: Bearer` を付与 |
| T-17 | 異常系 | HTTP 403 | ステータスを含む例外（= ビルド失敗） |
| T-18 | 異常系 | 全ページが 100 件で返り続ける | 50 ページで打ち切り例外 |

### `CSP`（`front/src/lib/csp.test.ts`）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-19 | 正常系 | ディレクティブの連結 | `'; '` 区切りの 1 行 |
| T-20 | 異常系 | `script-src` | `'none'` のまま（JS を許可していない） |
| T-21 | 異常系 | `'unsafe-inline'` / `'unsafe-eval'` | 含まない |

### ビルド成果物（`front/tests/csp-output.test.ts`、`npm run test:dist`）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-22 | 正常系 | CSP meta タグ | `csp.ts` の定義どおり出力 |
| T-23 | 正常系 | CSP meta とスタイルシートの順序 | CSP が先（meta CSP は後続リソースにのみ効く） |
| T-24 | 準正常系 | `<script>` | 含まない |
| T-25 | 準正常系 | `style` 属性 / `<style>` | 含まない |
| T-26 | 準正常系 | リソース取得が発生する `<link>`（stylesheet / icon / preload）と `<img>` の参照先 | すべてルート相対パス（自サイト）。canonical 等のメタ情報 `<link>` は取得されないため対象外 |
| T-27 | 異常系 | `'unsafe-inline'` / `'unsafe-eval'` | 含まない |
| T-28 | 異常系 | `*` / `https:` / `http:` / `data:` | 含まない |

### ビルド成果物の OGP（`front/tests/ogp-output.test.ts`、`npm run test:dist`）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-29 | 正常系 | `og:url` / canonical | `https://kojikawazu.github.io/my-github-index/`（末尾スラッシュ付き） |
| T-30 | 正常系 | `og:title` / `og:description` | `<title>` / meta description と一致 |
| T-31 | 正常系 | `og:type` / `og:locale` / `twitter:card` | `website` / `ja_JP` / `summary` |
| T-32 | 準正常系 | `og:url` の末尾スラッシュ | 欠落していない（301 になる URL でない） |
| T-33 | 準正常系 | `og:url` のホスト | localhost 等の開発用 URL でない |
| T-34 | 準正常系 | `og:image` / `twitter:image` | 出力しない（画像なし方針） |
| T-35 | 異常系 | `og:url` のスキーム | https の絶対 URL |
| T-36 | 異常系 | OGP 各値 | 空文字でない |

### ビルド成果物のフッター（`front/tests/footer-output.test.ts`、`npm run test:dist`）

| ID | 分類 | ケース概要 | 期待結果 |
|----|------|-----------|---------|
| T-37 | 正常系 | 最終ビルド時刻の表示テキスト | `Last built: YYYY/MM/DD HH:mm (JST)`（ラベル直後の空白が HTML 圧縮で消えない） |
| T-38 | 準正常系 | 表示時刻（JST）と `datetime` 属性（UTC） | 同じ時刻を指す |
| T-39 | 異常系 | 不正な日時 | `Invalid Date` を表示しない |

比率: 正常系 13 : 準正常系 + 異常系 26（目安 1:2 を満たす）。

## カバレッジ目標

- 数値目標は設けない。`front/src/lib/` の**全 export 関数**について、正常系と主要な分岐（フォールバック・除外・エラー）をテストで押さえることを基準とする。
- 新しいロジックを `lib/` に追加する際は、同一 PR でテストケースを追加し、本書の表も更新する。

## テストツール

| 項目 | 採用 | 備考 |
|------|------|------|
| テストフレームワーク | Vitest | `npm test`（= `vitest run src`、ユニット）/ `npm run test:dist`（= `vitest run tests`、ビルド後）。設定ファイルなし |
| モック | Vitest 組み込み（`vi.stubGlobal` / `vi.stubEnv`） | `fetch` と環境変数のみ差し替える |
| 型定義 | `@types/node` | `process.env` の型解決用 |
| CI 統合 | GitHub Actions（`.github/workflows/ci.yml`） | `main` 向け PR ごとに check / test / build を実行。詳細は docs/09「CI（PR 時の品質ゲート）」 |
