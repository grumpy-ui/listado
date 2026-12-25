import { useState, useEffect } from "react";
import { IconClose, IconSun, IconMoon, SketchUnderline } from "./SketchIcons";
import { useEscapeKey } from "../lib/useEscapeKey";
import "./Options.css";

function Options({ onClose, language }) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedFont, setSelectedFont] = useState("patrick-hand");

  const translations = {
    en: {
      options: "Options",
      darkMode: "Dark Mode",
      font: "Font",
      close: "Close",
      light: "Light",
      dark: "Dark",
      patrickHand: "Patrick Hand",
      roboto: "Roboto",
      openSans: "Open Sans",
      lato: "Lato",
      montserrat: "Montserrat",
      apply: "Apply",
      reset: "Reset to Default",
    },
    ro: {
      options: "Opțiuni",
      darkMode: "Mod Întunecat",
      font: "Font",
      close: "Închide",
      light: "Luminos",
      dark: "Întunecat",
      patrickHand: "Patrick Hand",
      roboto: "Roboto",
      openSans: "Open Sans",
      lato: "Lato",
      montserrat: "Montserrat",
      apply: "Aplică",
      reset: "Resetează la implicit",
    },
    es: {
      options: "Opciones",
      darkMode: "Modo Oscuro",
      font: "Fuente",
      close: "Cerrar",
      light: "Claro",
      dark: "Oscuro",
      patrickHand: "Patrick Hand",
      roboto: "Roboto",
      openSans: "Open Sans",
      lato: "Lato",
      montserrat: "Montserrat",
      apply: "Aplicar",
      reset: "Restablecer",
    },
  };

  const t = translations[language];

  const fonts = [
    { id: "patrick-hand", name: t.patrickHand, preview: "Aa" },
    { id: "roboto", name: t.roboto, preview: "Aa" },
    { id: "open-sans", name: t.openSans, preview: "Aa" },
    { id: "lato", name: t.lato, preview: "Aa" },
    { id: "montserrat", name: t.montserrat, preview: "Aa" },
  ];

  useEffect(() => {
    // Load saved settings from localStorage
    const savedDarkMode = localStorage.getItem("darkMode") === "true";
    const savedFont = localStorage.getItem("selectedFont") || "patrick-hand";

    setIsDarkMode(savedDarkMode);
    setSelectedFont(savedFont);

    // Apply saved settings
    applyDarkMode(savedDarkMode);
    applyFont(savedFont);
  }, []);

  const applyDarkMode = (darkMode) => {
    if (darkMode) {
      document.body.classList.add("theme-dark");
    } else {
      document.body.classList.remove("theme-dark");
    }
  };

  const applyFont = (font) => {
    // Remove existing font classes
    document.body.classList.remove(
      "font-patrick-hand",
      "font-roboto",
      "font-open-sans",
      "font-lato",
      "font-montserrat"
    );
    // Add new font class
    document.body.classList.add(`font-${font}`);
  };

  const handleDarkModeToggle = (darkMode) => {
    setIsDarkMode(darkMode);
    applyDarkMode(darkMode);
    localStorage.setItem("darkMode", darkMode.toString());
  };

  const handleFontChange = (font) => {
    setSelectedFont(font);
    applyFont(font);
    localStorage.setItem("selectedFont", font);
  };

  const handleReset = () => {
    handleDarkModeToggle(false);
    handleFontChange("patrick-hand");
  };

  useEscapeKey(true, onClose);
  return (
    <div className="sheet-overlay" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="options-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet__header">
          <h2 id="options-title" className="sheet__title">
            {t.options}
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={t.close}
          >
            <IconClose />
          </button>
        </header>
        <div className="sheet__body">
          <h3 className="options-heading">{t.darkMode}</h3>
          <div className="options-toggles">
            <button
              type="button"
              className="ink-button"
              aria-pressed={!isDarkMode}
              onClick={() => handleDarkModeToggle(false)}
            >
              <IconSun />
              {t.light}
            </button>
            <button
              type="button"
              className="ink-button"
              aria-pressed={isDarkMode}
              onClick={() => handleDarkModeToggle(true)}
            >
              <IconMoon />
              {t.dark}
            </button>
          </div>
          <h3 className="options-heading">{t.font}</h3>
          <ul className="options-fonts">
            {fonts.map((font) => (
              <li key={font.id}>
                <button
                  type="button"
                  className={`options-font font-${font.id} font-preview--${font.id}`}
                  aria-pressed={selectedFont === font.id}
                  onClick={() => handleFontChange(font.id)}
                >
                  <span className="options-font__sample">{font.preview}</span>
                  <span className="options-font__name">
                    {font.name}
                    {selectedFont === font.id && (
                      <SketchUnderline className="options-font__mark" />
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="options-actions">
            <button type="button" className="ink-link" onClick={handleReset}>
              {t.reset}
              <SketchUnderline />
            </button>
            <button
              type="button"
              className="ink-button ink-button--primary"
              onClick={onClose}
            >
              {t.apply}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
export default Options;
