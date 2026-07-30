// store.js — 在庫データのCRUDと入出庫ログを扱う純粋関数群。
// store は { items: { [code]: item }, movements: [] } の形（JSONでそのまま永続化できる）。
// 時刻は呼び出し側から `now`（ISO文字列）で渡す＝テスト・デモ実行を決定的に再現できるようにするため
// （CLIから使うときは new Date().toISOString() を渡す）。

const { validateItem } = require('./validate');

function createItem(store, input, now) {
  const { ok, errors } = validateItem(input);
  if (!ok) return { store, result: { ok: false, errors } };
  if (store.items[input.code]) {
    return { store, result: { ok: false, errors: [`code ${input.code} は既に存在します（重複）`] } };
  }
  const item = { code: input.code, name: input.name, quantity: input.quantity, unitPrice: input.unitPrice, updatedAt: now };
  const items = { ...store.items, [input.code]: item };
  const movements = [...store.movements, { code: input.code, type: 'create', delta: item.quantity, reason: input.reason || '新規登録', at: now }];
  return { store: { items, movements }, result: { ok: true, item } };
}

function updateQuantity(store, code, delta, reason, now) {
  const existing = store.items[code];
  if (!existing) return { store, result: { ok: false, errors: [`code ${code} が見つかりません`] } };
  const quantity = existing.quantity + delta;
  if (quantity < 0) return { store, result: { ok: false, errors: [`${code} の在庫がマイナスになります（現在${existing.quantity}, 変動${delta}）`] } };
  const updated = { ...existing, quantity, updatedAt: now };
  const items = { ...store.items, [code]: updated };
  const movements = [...store.movements, { code, type: delta >= 0 ? 'in' : 'out', delta, reason: reason || null, at: now }];
  return { store: { items, movements }, result: { ok: true, item: updated } };
}

function deleteItem(store, code, now) {
  const existing = store.items[code];
  if (!existing) return { store, result: { ok: false, errors: [`code ${code} が見つかりません`] } };
  const items = { ...store.items };
  delete items[code];
  const movements = [...store.movements, { code, type: 'delete', delta: -existing.quantity, reason: '廃番', at: now }];
  return { store: { items, movements }, result: { ok: true } };
}

function listItems(store) {
  return Object.values(store.items).sort((a, b) => a.code.localeCompare(b.code));
}

module.exports = { createItem, updateQuantity, deleteItem, listItems };
