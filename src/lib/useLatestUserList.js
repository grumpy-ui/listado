import { useEffect, useState } from "react";
import { subscribeToUserListsSimple } from "./firestore";
import { toDate } from "./dates";

const lastTouched = (list) =>
  (toDate(list.updatedAt) ?? toDate(list.createdAt))?.getTime() ?? 0;

// The signed-in user's most recently edited list. On the welcome screen,
// inventory "Add to list" goes there. Returns { status, listId, listName }:
//   status "idle" (not active), "loading", or "ready" (listId is null if the
//   user has no lists yet).
export function useLatestUserList(uid, active) {
  const [state, setState] = useState({
    uid: null,
    listId: null,
    listName: null,
  });

  useEffect(() => {
    if (!uid || !active) return undefined;
    return subscribeToUserListsSimple(uid, (lists) => {
      const latest = lists.reduce(
        (best, list) =>
          !best || lastTouched(list) > lastTouched(best) ? list : best,
        null,
      );
      setState({
        uid,
        listId: latest?.id ?? null,
        listName: latest?.name ?? null,
      });
    });
  }, [uid, active]);

  if (!uid || !active) return { status: "idle", listId: null, listName: null };
  if (state.uid !== uid)
    return { status: "loading", listId: null, listName: null };
  return { status: "ready", listId: state.listId, listName: state.listName };
}
