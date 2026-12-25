import { useEffect, useState } from "react";
import {
  canPromptInstall,
  dismissInstall,
  isInstallDismissed,
  isIOS,
  isStandalone,
  promptInstall,
  subscribeInstall,
} from "../lib/install";
import { IconClose, IconInstall, IconShare } from "./SketchIcons";
import "./InstallPrompt.css";

const translations = {
  en: {
    install: "Install app",
    dismiss: "Don't show install suggestion",
    iosTip: "Tap Share, then \u201cAdd to Home Screen\u201d to install.",
    closeTip: "Close tip",
  },
  ro: {
    install: "Instalează aplicația",
    dismiss: "Nu mai arăta sugestia de instalare",
    iosTip:
      "Apasă Partajează, apoi \u201eAdaugă pe ecranul principal\u201d pentru a instala.",
    closeTip: "Închide sfatul",
  },
  es: {
    install: "Instalar app",
    dismiss: "No mostrar la sugerencia de instalación",
    iosTip:
      "Toca Compartir y luego \u201cAñadir a pantalla de inicio\u201d para instalar.",
    closeTip: "Cerrar consejo",
  },
};

// A quiet pencil link that offers installing the app. Hidden when the app
// already runs installed, after the user dismisses it, and on browsers that
// can't install (no install prompt and not iOS).
function InstallPrompt({ language }) {
  const t = translations[language] || translations.en;
  const [canPrompt, setCanPrompt] = useState(canPromptInstall);
  const [dismissed, setDismissed] = useState(isInstallDismissed);
  const [showTip, setShowTip] = useState(false);
  const [standalone] = useState(isStandalone);
  const [ios] = useState(isIOS);

  useEffect(() => subscribeInstall(() => setCanPrompt(canPromptInstall())), []);

  if (standalone || dismissed || !(canPrompt || ios)) return null;

  const handleInstall = async () => {
    if (canPrompt) {
      const accepted = await promptInstall();
      if (accepted) setDismissed(true);
      return;
    }
    setShowTip((open) => !open);
  };

  const handleDismiss = () => {
    dismissInstall();
    setDismissed(true);
  };

  return (
    <div className="install-prompt">
      <div className="install-prompt__row">
        <button
          type="button"
          className="install-prompt__link pencil"
          onClick={handleInstall}
          aria-expanded={canPrompt ? undefined : showTip}
          aria-controls={canPrompt ? undefined : "install-tip"}
        >
          <IconInstall size={20} />
          <span>{t.install}</span>
        </button>
        <button
          type="button"
          className="icon-button install-prompt__dismiss pencil"
          onClick={handleDismiss}
          aria-label={t.dismiss}
        >
          <IconClose size={18} />
        </button>
      </div>
      {showTip && (
        <div id="install-tip" className="install-tip" role="status">
          <IconShare size={20} className="install-tip__icon" />
          <p className="install-tip__text">{t.iosTip}</p>
          <button
            type="button"
            className="icon-button"
            onClick={() => setShowTip(false)}
            aria-label={t.closeTip}
          >
            <IconClose size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

export default InstallPrompt;
