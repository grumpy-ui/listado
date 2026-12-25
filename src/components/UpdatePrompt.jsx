import { useRegisterSW } from "virtual:pwa-register/react";
import { IconClose } from "./SketchIcons";
import "./InstallPrompt.css";

const translations = {
  en: {
    ready: "A new version of Listado is ready.",
    reload: "Reload",
    later: "Later",
  },
  ro: {
    ready: "O versiune nouă Listado este gata.",
    reload: "Reîncarcă",
    later: "Mai târziu",
  },
  es: {
    ready: "Hay una nueva versión de Listado.",
    reload: "Recargar",
    later: "Más tarde",
  },
};

const HOUR = 60 * 60 * 1000;
// One timer per page, even if the component remounts.
let updateTimer = null;

// Registers the service worker and offers a reload when a new deploy is
// waiting. The new worker only activates when the user taps Reload, so a
// half-typed item is never lost to an automatic refresh.
function UpdatePrompt({ language }) {
  const t = translations[language] || translations.en;
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      if (!registration || updateTimer) return;
      // Installed apps can stay open for days: check for deploys hourly.
      updateTimer = setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, HOUR);
    },
    onRegisterError(error) {
      console.error("Service worker registration failed:", error);
    },
  });

  if (!needRefresh) return null;

  return (
    <div className="notice update-prompt" role="status">
      <span className="update-prompt__text">{t.ready}</span>
      <button
        type="button"
        className="ink-button ink-button--primary"
        onClick={() => updateServiceWorker(true)}
      >
        {t.reload}
      </button>
      <button
        type="button"
        className="icon-button"
        onClick={() => setNeedRefresh(false)}
        aria-label={t.later}
      >
        <IconClose size={18} />
      </button>
    </div>
  );
}

export default UpdatePrompt;
