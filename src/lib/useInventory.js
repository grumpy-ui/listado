import { useEffect, useState } from "react";
import { subscribeToInventory } from "./inventoryStore";

const IDLE = { uid: null, items: [], status: "idle", error: null };

// Live household inventory of a signed-in user.
// status: "idle" | "loading" | "ready" | "error". Pass null when signed out.
export function useInventory(uid) {
  const [state, setState] = useState(IDLE);

  useEffect(() => {
    if (!uid) return undefined;
    return subscribeToInventory(
      uid,
      (items) => setState({ uid, items, status: "ready", error: null }),
      (error) =>
        setState((s) => ({ ...s, uid, status: "error", error: error?.code ?? "unknown" })),
    );
  }, [uid]);

  // Never hand out another user's items while the new user's load.
  if (!uid) return IDLE;
  if (state.uid !== uid) return { ...IDLE, uid, status: "loading" };
  return state;
}
