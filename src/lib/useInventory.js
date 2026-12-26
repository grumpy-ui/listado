import { useEffect, useState } from "react";
import { subscribeToInventory } from "./inventoryStore";

const IDLE = { listId: null, items: [], status: "idle", error: null };

// Live inventory for a list. status: "idle" | "loading" | "ready" | "error".
// Pass null to stop listening (for example on /list/new or a missing list).
export function useInventory(listId) {
  const [state, setState] = useState(IDLE);

  useEffect(() => {
    if (!listId) return undefined;
    return subscribeToInventory(
      listId,
      (items) => setState({ listId, items, status: "ready", error: null }),
      (error) =>
        setState((s) => ({ ...s, listId, status: "error", error: error?.code ?? "unknown" })),
    );
  }, [listId]);

  // Never hand out another list's items while the new list loads.
  if (!listId) return IDLE;
  if (state.listId !== listId) return { ...IDLE, listId, status: "loading" };
  return state;
}
