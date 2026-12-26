import { useEffect } from "react";
import { IconClose } from "./SketchIcons";
import "./Toast.css";

// A small paper slip pinned above the bottom edge. Non-blocking: the page
// stays usable, and it hides itself after `toast.duration` ms.
//   toast: { id, message, actionLabel?, onAction?, duration? } | null
//   onDismiss(id) - only dismisses that toast, so an action that shows a
//                   follow-up toast is not cleared by its own dismissal.
function Toast({ toast, onDismiss, dismissLabel }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration ?? 6000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <span className="toast__message">{toast.message}</span>
          {toast.actionLabel && (
            <button
              type="button"
              className="ink-button ink-button--primary toast__action"
              onClick={() => {
                onDismiss(toast.id);
                toast.onAction?.();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            className="icon-button pencil"
            onClick={() => onDismiss(toast.id)}
            aria-label={dismissLabel}
          >
            <IconClose size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

export default Toast;
