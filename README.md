# 業務システムCRUDサンプル（在庫管理）

▸ [画面プレビュー](https://deskloom.github.io/screens/ops-crud/)（CLIの実行結果を静的HTMLで再現） ／ [ポートフォリオ内の掲載ページ](https://deskloom.github.io/#case-05)

登録・一覧・更新・削除（CRUD）に加えて、**CSV一括インポート／エクスポート**と**入出庫の変更ログ**を備えた小規模業務システムの制作サンプルです。在庫管理を題材にしていますが、同じCRUD＋CSVの構成は勤怠管理・受発注・会員管理のような Access／kintone 代替の小規模システムにそのまま転用できます。

> Excelやスプレッドシートで手作業の転記・重複チェックをしていた業務を、**登録・在庫変動・削除の記録が自動で残る**システムに置き換えます。

## 課題（Before）

- 在庫の増減をExcelで手入力すると、入力ミス・重複コードの見落とし・「いつ・なぜ数量が変わったか」の記録漏れが起きやすい。
- 仕入先から届くCSVを毎回手でコピー＆ペーストして転記している。
- 「今の在庫」だけでなく「何が・いつ・なぜ動いたか」を追いたいが、Excelの上書き入力では履歴が残らない。

## 解決（After）

```
登録（create）─┐
CSV一括インポート（import）─┼→ 在庫マスタ（items）
入出庫（update: 数量±delta）─┤     └─ 変更ごとに movements（入出庫ログ）へ自動記録
削除（delete）─┘                     └─ 種別（create/in/out/delete）・差分・理由・日時を保持

在庫マスタ → CSVエクスポート（export）→ 帳票・他システムへの連携用CSV
```

バリデーション（コード重複・数量マイナス化・型チェック）は登録・更新の**全経路で共通の関数**（`src/validate.js` / `src/store.js`）を通すため、CLIから入れてもCSVから入れても同じルールが効きます。

## 実行結果（サンプル）

初期在庫3件に対し、CSV一括インポート（1件追加・1件は重複でスキップ）→ 出庫 → 入庫 → 廃番（削除）→ CSVエクスポートを実行した結果です。

```
## インポート結果
- 追加: SKU-004
- スキップ: SKU-002（code SKU-002 は既に存在します（重複））

## 現在庫（エクスポート後）
| code | name | quantity | unitPrice | updatedAt |
|---|---|---|---|---|
| SKU-001 | ノートPC 14インチ | 7 | 68000 | 2026-07-31T09:05:00.000Z |
| SKU-003 | USB-Cハブ | 45 | 3200 | 2026-07-31T09:10:00.000Z |
| SKU-004 | モバイルディスプレイ | 8 | 15800 | 2026-07-31T09:00:00.000Z |

## 入出庫ログ（movements）
| code | type | delta | reason | at |
|---|---|---|---|---|
| SKU-004 | create | 8 | 新規登録 | 2026-07-31T09:00:00.000Z |
| SKU-001 | out | -5 | 出庫: 発注分出荷 | 2026-07-31T09:05:00.000Z |
| SKU-003 | in | 20 | 入庫: 定期発注分 | 2026-07-31T09:10:00.000Z |
| SKU-002 | delete | -40 | 廃番 | 2026-07-31T09:15:00.000Z |
```

同一の実行結果は [`reports/summary_sample.md`](reports/summary_sample.md) と [`reports/export_sample.csv`](reports/export_sample.csv) にコミット済みです。

## 実際に動かす

外部依存なしで、そのまま再現できます（時刻を固定値で扱っているため毎回同じ結果になります）。

```bash
node src/runDemo.js
```

CLIとしても直接操作できます（この場合は実時刻・`data/inventory.json` を使います）。

```bash
node src/cli.js add    --code SKU-005 --name "USBメモリ 64GB" --quantity 30 --unitPrice 1200
node src/cli.js update --code SKU-005 --delta -3 --reason "出庫: サンプル配布"
node src/cli.js list
node src/cli.js import --csv fixtures/import_sample.csv
node src/cli.js export --csv reports/export.csv
node src/cli.js delete --code SKU-005
```

## 構成

| ファイル | 役割 |
|---|---|
| `src/validate.js` | 登録・更新データのバリデーション（コード/数量/単価の型・範囲チェック） |
| `src/store.js` | CRUD＋入出庫ログの中核ロジック（純粋関数。時刻は引数で受け取り決定的） |
| `src/csv.js` | 依存ゼロの最小CSVパーサ／生成 |
| `src/cli.js` | `add / update / delete / list / import / export` の各コマンドを持つCLI |
| `src/runDemo.js` | 登録〜削除〜エクスポートまでを固定シナリオで通しで実行する検証ハーネス |
| `data/inventory.sample.json` | 初期在庫のサンプル（すべて架空） |
| `fixtures/import_sample.csv` | CSVインポート用サンプル（新規1件＋重複1件） |
| `reports/` | 実行結果のサンプル（コミット済み） |

## 備考

- 掲載データはすべて架空です。実在の企業・在庫・取引情報は含みません。
- CSVパーサはヘッダー行必須のシンプルな実装です（セル内カンマ・ダブルクォートのエスケープなどRFC4180の完全対応は本サンプルのスコープ外）。
- 技術スタック: Node.js（外部npm依存なし）。
