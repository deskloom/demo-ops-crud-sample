// csv.js — 依存ゼロの最小CSVパーサ／生成。ヘッダー行必須・カンマ区切り前提のシンプル実装
// （セル内カンマ・ダブルクォートのエスケープなどRFC4180の完全対応はこのサンプルのスコープ外）。

function parseCsv(text) {
  const lines = text.replace(/\r\n/g, '\n').trim().split('\n');
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).filter((l) => l.trim().length > 0).map((line) => {
    const cells = line.split(',').map((c) => c.trim());
    const row = {};
    headers.forEach((h, i) => { row[h] = cells[i] ?? ''; });
    return row;
  });
}

function toCsv(rows, headers) {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => String(row[h] ?? '')).join(','));
  }
  return lines.join('\n') + '\n';
}

// CSVの行（文字列のみ）を在庫アイテム（数値型に変換済み）に変換する。
function itemFromCsvRow(row) {
  return {
    code: row.code,
    name: row.name,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unitPrice),
  };
}

module.exports = { parseCsv, toCsv, itemFromCsvRow };
