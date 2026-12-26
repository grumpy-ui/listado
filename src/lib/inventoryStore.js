// Firestore access for the house inventory and the barcode cache.
//
// Both live under the shopping list, so everyone who has the list link shares
// the same inventory in real time (option A in the design):
//   shopping-lists/{listId}/inventory/{itemId}
//   shopping-lists/{listId}/barcodeCache/{barcode}
//
// Writes return promises but callers should not await them for UI updates:
// Firestore applies them to local listeners at once and queues them while
// offline, and the promise only settles once the server confirms.
import { db } from "../firebase";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { isValidBarcode, planRestock, findByNormalizedName, toInventoryItem } from "./inventory";

const inventoryCol = (listId) =>
  collection(db, "shopping-lists", listId, "inventory");
const itemDoc = (listId, itemId) =>
  doc(db, "shopping-lists", listId, "inventory", itemId);
const cacheDoc = (listId, code) =>
  doc(db, "shopping-lists", listId, "barcodeCache", code);

export function subscribeToInventory(listId, onData, onError) {
  return onSnapshot(
    inventoryCol(listId),
    (snap) => onData(snap.docs.map((d) => toInventoryItem(d.id, d.data()))),
    (error) => onError?.(error),
  );
}

export function newInventoryItemId(listId) {
  return doc(inventoryCol(listId)).id;
}

export function createInventoryItem(listId, id, fields) {
  return setDoc(itemDoc(listId, id), {
    ...fields,
    id,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function updateInventoryItem(listId, id, fields) {
  return updateDoc(itemDoc(listId, id), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}

export function setInventoryStatus(listId, id, status) {
  return updateInventoryItem(listId, id, { status });
}

export function deleteInventoryItem(listId, id) {
  return deleteDoc(itemDoc(listId, id));
}

// Undo for a delete: writes the item back with its original id.
export function restoreInventoryItem(listId, item) {
  const rest = { ...item };
  delete rest.updatedAt;
  return setDoc(itemDoc(listId, item.id), {
    ...rest,
    createdAt: item.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// Checked off on the shopping list -> create or top up the inventory item.
// Matches against the items already in memory, so it works offline.
// Returns "created" or "updated".
export function restockFromShopping(listId, inventoryItems, shoppingItem) {
  const existing = findByNormalizedName(inventoryItems, shoppingItem.text);
  const plan = planRestock(existing, shoppingItem);
  if (plan.type === "create") {
    const id = newInventoryItemId(listId);
    return { result: "created", write: createInventoryItem(listId, id, plan.fields) };
  }
  const patch = { status: plan.status };
  if (plan.quantityDelta > 0) patch.quantity = increment(plan.quantityDelta);
  return { result: "updated", write: updateInventoryItem(listId, plan.id, patch) };
}

// Barcode cache. Reads give up after `timeoutMs`, because offline getDoc can
// wait a long time before failing; a slow or failed read counts as a miss.
export async function getCachedProduct(listId, code, timeoutMs = 4000) {
  if (!isValidBarcode(code)) return null;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });
  try {
    const snap = await Promise.race([getDoc(cacheDoc(listId, code)), timeout]);
    if (!snap || !snap.exists()) return null;
    const data = snap.data();
    return typeof data.name === "string" && data.name.trim() !== "" ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function cacheProduct(listId, { barcode, name, suggestedZone, suggestedUnit, source }) {
  if (!isValidBarcode(barcode)) return Promise.resolve();
  return setDoc(cacheDoc(listId, barcode), {
    barcode,
    name,
    suggestedZone,
    suggestedUnit: suggestedUnit ?? null,
    source,
    updatedAt: serverTimestamp(),
  });
}
