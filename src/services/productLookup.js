// Barcode -> product name, cache first:
//   1. shopping-lists/{listId}/barcodeCache/{code}
//   2. Open Food Facts (https://world.openfoodfacts.org)
// The service worker has no route for these requests, so they always go to
// the network and are never served stale.
import { getCachedProduct } from "../lib/inventoryStore";
import { isValidBarcode, NAME_MAX, ZONES, DEFAULT_ZONE } from "../lib/inventory";

const OFF_URL = "https://world.openfoodfacts.org/api/v2/product/";
const OFF_TIMEOUT_MS = 6000;
const FIELDS = [
  "product_name",
  "product_name_en",
  "product_name_ro",
  "product_name_es",
  "generic_name",
  "brands",
  "quantity",
  "categories_tags",
].join(",");

// Product text comes from a public database: keep it short and plain.
function cleanText(value) {
  return String(value ?? "")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX);
}

const FREEZER_TAGS = ["frozen", "ice-cream", "surgeles"];
const FRIDGE_TAGS = [
  "dairies", "milks", "cheeses", "yogurts", "butters", "creams", "eggs",
  "meats", "poultries", "fishes", "seafood", "hams", "sausages",
  "fresh", "refrigerated", "chilled", "tofu",
];

export function suggestZone(categoryTags = []) {
  const tags = categoryTags.join(" ").toLowerCase();
  if (FREEZER_TAGS.some((t) => tags.includes(t))) return "freezer";
  if (FRIDGE_TAGS.some((t) => tags.includes(t))) return "fridge";
  return DEFAULT_ZONE;
}

// "400.0 g" -> "g", "1 L" -> "L", "6 x 33 cl" -> "cl"; null if unknown.
export function suggestUnit(quantityText) {
  const m = /\d[\d.,\s]*\s*(kg|g|mg|ml|cl|dl|l)\b/i.exec(String(quantityText ?? ""));
  if (!m) return null;
  const unit = m[1].toLowerCase();
  return unit === "l" ? "L" : unit;
}

function productName(p, language) {
  return (
    cleanText(p[`product_name_${language}`]) ||
    cleanText(p.product_name) ||
    cleanText(p.product_name_en) ||
    cleanText(p.generic_name) ||
    cleanText(p.brands)
  );
}

// Resolves to { status, product }:
//   status "cached" | "found"  -> product { name, suggestedZone, suggestedUnit, source }
//   status "notFound" | "offline" | "invalid" -> product null
export async function lookupBarcode(listId, code, language = "en") {
  if (!isValidBarcode(code)) return { status: "invalid", product: null };

  const cached = await getCachedProduct(listId, code);
  if (cached) {
    return {
      status: "cached",
      product: {
        name: cleanText(cached.name),
        suggestedZone: ZONES.includes(cached.suggestedZone) ? cached.suggestedZone : DEFAULT_ZONE,
        suggestedUnit: cached.suggestedUnit ? cleanText(cached.suggestedUnit) : null,
        source: cached.source === "openfoodfacts" ? "openfoodfacts" : "manual",
      },
    };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { status: "offline", product: null };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OFF_TIMEOUT_MS);
  try {
    const res = await fetch(`${OFF_URL}${code}.json?fields=${FIELDS}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (res.status === 404) return { status: "notFound", product: null };
    if (!res.ok) return { status: "offline", product: null };
    const body = await res.json();
    const p = body?.product;
    const name = body?.status === 1 && p ? productName(p, language) : "";
    if (!name) return { status: "notFound", product: null };
    return {
      status: "found",
      product: {
        name,
        suggestedZone: suggestZone(Array.isArray(p.categories_tags) ? p.categories_tags : []),
        suggestedUnit: suggestUnit(p.quantity),
        source: "openfoodfacts",
      },
    };
  } catch {
    // Network failure or timeout: the user can still type the name.
    return { status: "offline", product: null };
  } finally {
    clearTimeout(timer);
  }
}
