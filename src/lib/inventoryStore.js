// Firestore access for the house inventory and the barcode cache.
//
// Both belong to the signed-in user, so one household inventory follows them
// across every list (and syncs live across their devices):
//   users/{uid}/inventory/{itemId}
//   users/{uid}/barcodeCache/{barcode}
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

const inventoryCol = (uid) => collection(db, "users", uid, "inventory");
const itemDoc = (uid, itemId) => doc(db, "users", uid, "inventory", itemId);
const cacheDoc = (uid, code) => doc(db, "users", uid, "barcodeCache", code);

export function subscribeToInventory(uid, onData, onError) {
  return onSnapshot(
    inventoryCol(uid),
    (snap) => onData(snap.docs.map((d) => toInventoryItem(d.id, d.data()))),
    (error) => onError?.(error),
  );
}

export function newInventoryItemId(uid) {
  return doc(inventoryCol(uid)).id;
}

export function createInventoryItem(uid, id, fields) {
  return setDoc(itemDoc(uid, id), {
    ...fields,
    id,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function updateInventoryItem(uid, id, fields) {
  return updateDoc(itemDoc(uid, id), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}

export function setInventoryStatus(uid, id, status) {
  return updateInventoryItem(uid, id, { status });
}

export function deleteInventoryItem(uid, id) {
  return deleteDoc(itemDoc(uid, id));
}

// Undo for a delete: writes the item back with its original id.
export function restoreInventoryItem(uid, item) {
  const rest = { ...item };
  delete rest.updatedAt;
  return setDoc(itemDoc(uid, item.id), {
    ...rest,
    createdAt: item.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// Checked off on the shopping list -> create or top up the inventory item.
// Matches against the items already in memory, so it works offline.
// Returns "created" or "updated".
export function restockFromShopping(uid, inventoryItems, shoppingItem) {
  const existing = findByNormalizedName(inventoryItems, shoppingItem.text);
  const plan = planRestock(existing, shoppingItem);
  if (plan.type === "create") {
    const id = newInventoryItemId(uid);
    return { result: "created", write: createInventoryItem(uid, id, plan.fields) };
  }
  const patch = { status: plan.status };
  if (plan.quantityDelta > 0) patch.quantity = increment(plan.quantityDelta);
  return { result: "updated", write: updateInventoryItem(uid, plan.id, patch) };
}

// Barcode cache. Reads give up after `timeoutMs`, because offline getDoc can
// wait a long time before failing; a slow or failed read counts as a miss.
export async function getCachedProduct(uid, code, timeoutMs = 4000) {
  if (!isValidBarcode(code)) return null;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });
  try {
    const snap = await Promise.race([getDoc(cacheDoc(uid, code)), timeout]);
    if (!snap || !snap.exists()) return null;
    const data = snap.data();
    return typeof data.name === "string" && data.name.trim() !== "" ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function cacheProduct(uid, { barcode, name, suggestedZone, suggestedUnit, source }) {
  if (!isValidBarcode(barcode)) return Promise.resolve();
  return setDoc(cacheDoc(uid, barcode), {
    barcode,
    name,
    suggestedZone,
    suggestedUnit: suggestedUnit ?? null,
    source,
    updatedAt: serverTimestamp(),
  });
}
