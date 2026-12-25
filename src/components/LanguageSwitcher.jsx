import { SketchUnderline } from "./SketchIcons";
import "./LanguageSwitcher.css";

const LANGUAGES = [
  { code: "en", label: "EN", name: "English" },
  { code: "ro", label: "RO", name: "Română" },
  { code: "es", label: "ES", name: "Español" },
];

const GROUP_LABELS = { en: "Language", ro: "Limbă", es: "Idioma" };

function LanguageSwitcher({ language, onChange, label }) {
  return (
    <div
      className="language-switcher"
      role="group"
      aria-label={label || GROUP_LABELS[language]}
    >
      {LANGUAGES.map((lang, index) => {
        const selected = lang.code === language;
        return (
          <span className="language-switcher__item" key={lang.code}>
            {index > 0 && (
              <span className="language-switcher__sep" aria-hidden="true">
                ·
              </span>
            )}
            <button
              type="button"
              className={`language-switcher__button${
                selected ? " language-switcher__button--selected" : ""
              }`}
              aria-label={lang.name}
              aria-pressed={selected}
              onClick={() => onChange(lang.code)}
            >
              {lang.label}
              {selected && (
                <SketchUnderline className="language-switcher__underline" />
              )}
            </button>
          </span>
        );
      })}
    </div>
  );
}

export default LanguageSwitcher;
