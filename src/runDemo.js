// runDemo.js — 登録・CSV一括インポート・在庫変動（入出庫）・削除・CSVエクスポートを
// 通しで実行する検証ハーネス。時刻は固定値を使うため、何度実行しても同じ結果になる
// （このリポジトリの動作確認・reports/配下のサンプルはこの経路で生成している）。

const fs = require('fs');
const path = require('path');
const { createItem, updateQuantity, deleteItem, listItems } = require('./store');
const { parseCsv, toCsv, itemFromCsvRow } = require('./csv');

const ROOT = path.join(__dirname, '..');
const NOW = [
  '2026-07-31T09:00:00.000Z', // インポート
  '2026-07-31T09:05:00.000Z', // 出庫
  '2026-07-31T09:10:00.000Z', // 入庫
  '2026-07-31T09:15:00.000Z', // 廃番
];

function main() {
  let store = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'inventory.sample.json'), 'utf8'));

  // 1. CSV一括インポート（新規1件・重複1件をスキップ）
  const csvText = fs.readFileSync(path.join(ROOT, 'fixtures', 'import_sample.csv'), 'utf8');
  const importLog = [];
  for (const row of parseCsv(csvText)) {
    const { store: next, result } = createItem(store, itemFromCsvRow(row), NOW[0]);
    if (result.ok) { store = next; importLog.push(`追加: ${result.item.code}`); }
    else { importLog.push(`スキップ: ${row.code}（${result.errors.join(' / ')}）`); }
  }

  // 2. 出庫（発注分の出荷）
  store = updateQuantity(store, 'SKU-001', -5, '出庫: 発注分出荷', NOW[1]).store;

  // 3. 入庫（定期発注分の入荷）
  store = updateQuantity(store, 'SKU-003', 20, '入庫: 定期発注分', NOW[2]).store;

  // 4. 廃番（削除）
  store = deleteItem(store, 'SKU-002', NOW[3]).store;

  // 5. CSVエクスポート
  const items = listItems(store);
  const csv = toCsv(items, ['code', 'name', 'quantity', 'unitPrice', 'updatedAt']);
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'reports', 'export_sample.csv'), csv, 'utf8');

  // 6. サマリレポート
  const lines = [];
  lines.push('# 在庫管理デモ 実行結果');
  lines.push('');
  lines.push('## インポート結果');
  for (const l of importLog) lines.push(`- ${l}`);
  lines.push('');
  lines.push('## 現在庫（エクスポート後）');
  lines.push('| code | name | quantity | unitPrice | updatedAt |');
  lines.push('|---|---|---|---|---|');
  for (const it of items) lines.push(`| ${it.code} | ${it.name} | ${it.quantity} | ${it.unitPrice} | ${it.updatedAt} |`);
  lines.push('');
  lines.push('## 入出庫ログ（movements）');
  lines.push('| code | type | delta | reason | at |');
  lines.push('|---|---|---|---|---|');
  for (const m of store.movements) lines.push(`| ${m.code} | ${m.type} | ${m.delta} | ${m.reason || ''} | ${m.at} |`);
  const summary = lines.join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, 'reports', 'summary_sample.md'), summary, 'utf8');

  console.log(summary);
}

main();
