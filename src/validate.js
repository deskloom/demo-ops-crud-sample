// validate.js — 在庫アイテムの登録・更新前チェック。CSVインポート／CLI直接入力の両方で共通利用する。

function validateItem(item) {
  const errors = [];
  if (!item.code || typeof item.code !== 'string') errors.push('code は必須の文字列です');
  if (!item.name || typeof item.name !== 'string') errors.push('name は必須の文字列です');
  if (!Number.isInteger(item.quantity) || item.quantity < 0) errors.push('quantity は0以上の整数である必要があります');
  if (typeof item.unitPrice !== 'number' || Number.isNaN(item.unitPrice) || item.unitPrice < 0) errors.push('unitPrice は0以上の数値である必要があります');
  return { ok: errors.length === 0, errors };
}

module.exports = { validateItem };
