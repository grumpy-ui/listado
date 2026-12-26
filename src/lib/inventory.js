// Pure inventory helpers. No Firebase or DOM access, so they are easy to test.
//
// Inventory item shape (Firestore: shopping-lists/{listId}/inventory/{id}):
// { id, name, normalizedName, zone, status, quantity, unit, barcode,
//   expiresAt, createdAt, updatedAt }

export const ZONES = ["fridge", "freezer", "pantry", "household"];
export const STATUSES = ["plenty", "low", "empty"];
export const DEFAULT_ZONE = "pantry";
export const DEFAULT_STATUS = "plenty";
export const UNIT_SUGGESTIONS = ["pcs", "g", "kg", "ml", "L", "pack"];

export const NAME_MAX = 80;
export const UNIT_MAX = 20;
const QUANTITY_MAX = 1_000_000;
const SOON_DAYS = 3;

const BARCODE = /^\d{8,14}$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Lowercase, trimmed, single-spaced, without accents ("Pâine " -> "paine"),
// so "Lapte", "lapte" and "LAPTE " all match each other.
export function normalizeName(name) {
  return String(name ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const normalizeUnit = (unit) => String(unit ?? "").trim().toLowerCase();

export const isValidBarcode = (code) => BARCODE.test(String(code ?? ""));

export function nextStatus(status) {
  const i = STATUSES.indexOf(status);
  return STATUSES[(i + 1) % STATUSES.length];
}

export const needsRestock = (item) =>
  item.status === "low" || item.status === "empty";

// Firestore data -> a complete, safe item (unknown values fall back to
// defaults, so a bad document never breaks rendering).
export function toInventoryItem(id, data = {}) {
  const name = typeof data.name === "string" ? data.name : "";
  return {
    id,
    name,
    normalizedName:
      typeof data.normalizedName === "string"
        ? data.normalizedName
        : normalizeName(name),
    zone: ZONES.includes(data.zone) ? data.zone : DEFAULT_ZONE,
    status: STATUSES.includes(data.status) ? data.status : DEFAULT_STATUS,
    quantity: Number.isFinite(data.quantity) ? data.quantity : null,
    unit: typeof data.unit === "string" && data.unit !== "" ? data.unit : null,
    barcode: isValidBarcode(data.barcode) ? data.barcode : null,
    expiresAt: parseISODate(data.expiresAt) ? data.expiresAt : null,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

// "2 L", "6 pcs", "3"; "" when there is no quantity.
export function formatInventoryQuantity(item) {
  if (item.quantity === null || item.quantity === undefined) return "";
  const q = Number.isInteger(item.quantity)
    ? String(item.quantity)
    : String(Math.round(item.quantity * 100) / 100);
  return item.unit ? `${q} ${item.unit}` : q;
}

// Optional quantity: "" -> null; accepts "2", "1.5" and "1,5".
export function parseOptionalQuantity(str) {
  const s = String(str ?? "").trim().replace(",", ".");
  if (s === "") return { ok: true, value: null };
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false };
  const value = Number(s);
  if (!Number.isFinite(value) || value > QUANTITY_MAX) return { ok: false };
  return { ok: true, value };
}

function parseISODate(value) {
  const m = ISO_DATE.exec(String(value ?? ""));
  if (!m) return null;
  const [, y, mo, d] = m.map(Number);
  const date = new Date(y, mo - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d
  ) {
    return null; // e.g. 2025-02-31
  }
  return date;
}

// "expired" when the date has passed, "soon" within 3 days, otherwise null.
export function freshness(expiresAt, now = new Date()) {
  const date = parseISODate(expiresAt);
  if (!date) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((date - today) / 86_400_000);
  if (days < 0) return "expired";
  if (days <= SOON_DAYS) return "soon";
  return null;
}

// Zone, text search and "low / empty only", sorted by name.
export function filterInventory(items, { zone = "all", query = "", lowOnly = false } = {}) {
  const q = normalizeName(query);
  return items
    .filter((item) => zone === "all" || item.zone === zone)
    .filter((item) => !lowOnly || needsRestock(item))
    .filter((item) => q === "" || item.normalizedName.includes(q))
    .sort((a, b) => a.normalizedName.localeCompare(b.normalizedName));
}

export const countRestock = (items) => items.filter(needsRestock).length;

export function findByNormalizedName(items, name) {
  const n = normalizeName(name);
  return n === "" ? null : items.find((item) => item.normalizedName === n) ?? null;
}

// An unchecked shopping list item with the same name, if any.
export function findOpenShoppingItem(shoppingItems, name) {
  const n = normalizeName(name);
  return (
    shoppingItems.find((item) => !item.bought && normalizeName(item.text) === n) ??
    null
  );
}

// Validates the add/edit form. Returns { ok, fields } or { ok: false, errors }.
export function validateInventoryForm(form) {
  const errors = {};
  const name = String(form.name ?? "").trim().slice(0, NAME_MAX);
  if (name === "") errors.name = "nameRequired";

  const quantity = parseOptionalQuantity(form.quantity);
  if (!quantity.ok) errors.quantity = "invalidQuantity";

  const unit = String(form.unit ?? "").trim().slice(0, UNIT_MAX);
  const expiresAt = String(form.expiresAt ?? "").trim();
  if (expiresAt !== "" && !parseISODate(expiresAt)) errors.expiresAt = "invalidDate";

  const barcode = String(form.barcode ?? "").trim();
  if (barcode !== "" && !isValidBarcode(barcode)) errors.barcode = "invalidCode";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    fields: {
      name,
      normalizedName: normalizeName(name),
      zone: ZONES.includes(form.zone) ? form.zone : DEFAULT_ZONE,
      status: STATUSES.includes(form.status) ? form.status : DEFAULT_STATUS,
      quantity: quantity.value,
      unit: unit === "" ? null : unit,
      barcode: barcode === "" ? null : barcode,
      expiresAt: expiresAt === "" ? null : expiresAt,
    },
  };
}

// What checking off a shopping item should do to the inventory.
// - No matching item: create one in the pantry, marked plenty.
// - Matching item: mark it plenty, and add the bought quantity when both
//   sides count in the same unit (both unitless, or the same unit).
export function planRestock(existing, shoppingItem) {
  const boughtQty = Number.isFinite(shoppingItem.quantity) ? shoppingItem.quantity : 1;
  const boughtUnit = String(shoppingItem.unit ?? "").trim();

  if (!existing) {
    const hasAmount = boughtUnit !== "" || boughtQty > 1;
    const name = String(shoppingItem.text ?? "").trim().slice(0, NAME_MAX);
    return {
      type: "create",
      fields: {
        name,
        normalizedName: normalizeName(name),
        zone: DEFAULT_ZONE,
        status: "plenty",
        quantity: hasAmount ? boughtQty : null,
        unit: boughtUnit === "" ? null : boughtUnit.slice(0, UNIT_MAX),
        barcode: null,
        expiresAt: null,
      },
    };
  }

  const sameUnit = normalizeUnit(existing.unit) === normalizeUnit(boughtUnit);
  const quantityDelta =
    Number.isFinite(existing.quantity) && sameUnit ? boughtQty : 0;
  return { type: "update", id: existing.id, status: "plenty", quantityDelta };
}
