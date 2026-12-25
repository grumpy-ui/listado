// Pure, immutable item helpers. Item shape: { id, text, quantity, unit, bought }.

const POSITIVE_INTEGER = /^[1-9]\d*$/;

export function parseQuantity(str) {
  const s = String(str ?? "").trim();
  if (s === "") return { ok: true, value: 1 };
  if (!POSITIVE_INTEGER.test(s)) return { ok: false };
  const value = Number(s);
  if (!Number.isSafeInteger(value)) return { ok: false };
  return { ok: true, value };
}

const hasId = (item) => item.id !== undefined && item.id !== null && item.id !== "";

// Keeps existing ids. Legacy items get `legacy-<index>-<text>`, with a counter
// suffix when that id is already taken. Deterministic and idempotent.
export function ensureIds(items) {
  const used = new Set();
  for (const item of items) {
    if (hasId(item)) used.add(item.id);
  }
  return items.map((item, index) => {
    if (hasId(item)) return item;
    const base = `legacy-${index}-${item.text}`;
    let id = base;
    let counter = 1;
    while (used.has(id)) {
      id = `${base}-${counter++}`;
    }
    used.add(id);
    return { ...item, id };
  });
}

// Stable sort (Array.prototype.sort is stable), unbought first.
export function sortItems(items) {
  return [...items].sort((a, b) => a.bought - b.bought);
}

export function addItem(items, item) {
  return sortItems(ensureIds([...items, item]));
}

export function toggleItem(items, id) {
  const withIds = ensureIds(items);
  return sortItems(
    withIds.map((item) =>
      item.id === id ? { ...item, bought: !item.bought } : item,
    ),
  );
}

export function removeItem(items, id) {
  return sortItems(ensureIds(items).filter((item) => item.id !== id));
}

export function formatItemLabel(item) {
  return (
    item.text +
    (item.quantity > 1 || item.unit
      ? ` — ${item.quantity}${item.unit ? " " + item.unit : ""}`
      : "")
  );
}

// Quantity and unit text shown after an item name, or "" when quantity is 1
// and unit is empty. Same rule as formatItemLabel.
export function formatItemQuantity(item) {
  return item.quantity > 1 || item.unit
    ? `${item.quantity}${item.unit ? " " + item.unit : ""}`
    : "";
}

function generateId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createItem({ text, quantity, unit }) {
  return { id: generateId(), text, quantity, unit, bought: false };
}
