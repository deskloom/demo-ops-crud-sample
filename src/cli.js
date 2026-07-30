#!/usr/bin/env node
// cli.js — 在庫管理CLI。add/list/update/delete/import/export の各コマンドで
// data/inventory.json（既定・.gitignore対象）を読み書きする。実運用ではこのファイルを
// そのまま「業務システム」の永続データとして使える（勤怠・会員管理も同じCRUD＋CSVパターンで転用可能）。

const fs = require('fs');
const path = require('path');
const { createItem, updateQuantity, deleteItem, listItems } = require('./store');
const { parseCsv, toCsv, itemFromCsvRow } = require('./csv');

function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) o[key] = true;
    else { o[key] = next; i++; }
  }
  return o;
}

function loadStore(file) {
  if (!fs.existsSync(file)) return { items: {}, movements: [] };
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function saveStore(file, store) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(store, null, 2), 'utf8');
}

function printTable(items) {
  if (items.length === 0) { console.log('(在庫データなし)'); return; }
  console.log(['code', 'name', 'quantity', 'unitPrice', 'updatedAt'].join('\t'));
  for (const it of items) {
    console.log([it.code, it.name, it.quantity, it.unitPrice, it.updatedAt].join('\t'));
  }
}

function main() {
  const [, , cmd, ...rest] = process.argv;
  const o = parseArgs(rest);
  const file = o.file || path.join(__dirname, '..', 'data', 'inventory.json');
  const now = new Date().toISOString();
  let store = loadStore(file);

  switch (cmd) {
    case 'add': {
      const input = { code: o.code, name: o.name, quantity: Number(o.quantity), unitPrice: Number(o.unitPrice) };
      const { store: next, result } = createItem(store, input, now);
      if (!result.ok) { console.error('ERROR: ' + result.errors.join(' / ')); process.exit(2); }
      saveStore(file, next);
      console.log(`登録しました: ${result.item.code}`);
      break;
    }
    case 'update': {
      const { store: next, result } = updateQuantity(store, o.code, Number(o.delta), o.reason, now);
      if (!result.ok) { console.error('ERROR: ' + result.errors.join(' / ')); process.exit(2); }
      saveStore(file, next);
      console.log(`更新しました: ${result.item.code} → 在庫 ${result.item.quantity}`);
      break;
    }
    case 'delete': {
      const { store: next, result } = deleteItem(store, o.code, now);
      if (!result.ok) { console.error('ERROR: ' + result.errors.join(' / ')); process.exit(2); }
      saveStore(file, next);
      console.log(`削除しました: ${o.code}`);
      break;
    }
    case 'list': {
      printTable(listItems(store));
      break;
    }
    case 'import': {
      const csvText = fs.readFileSync(o.csv, 'utf8');
      const rows = parseCsv(csvText);
      let added = 0; let skipped = 0;
      for (const row of rows) {
        const { store: next, result } = createItem(store, itemFromCsvRow(row), now);
        if (result.ok) { store = next; added++; } else { skipped++; console.error(`SKIP ${row.code}: ${result.errors.join(' / ')}`); }
      }
      saveStore(file, store);
      console.log(`インポート完了: 追加${added}件 / スキップ${skipped}件`);
      break;
    }
    case 'export': {
      const rows = listItems(store);
      const csv = toCsv(rows, ['code', 'name', 'quantity', 'unitPrice', 'updatedAt']);
      fs.mkdirSync(path.dirname(o.csv), { recursive: true });
      fs.writeFileSync(o.csv, csv, 'utf8');
      console.log(`エクスポート完了: ${o.csv}（${rows.length}件）`);
      break;
    }
    default:
      console.error('usage: cli.js <add|update|delete|list|import|export> [--file path] [flags]');
      console.error('  add    --code <c> --name <n> --quantity <n> --unitPrice <n>');
      console.error('  update --code <c> --delta <±n> [--reason <text>]');
      console.error('  delete --code <c>');
      console.error('  list');
      console.error('  import --csv <path>');
      console.error('  export --csv <path>');
      process.exit(2);
  }
}

main();
