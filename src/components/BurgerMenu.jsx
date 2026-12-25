import { useEscapeKey } from "../lib/useEscapeKey";
import { IconClose, SketchUnderline } from "./SketchIcons";
import "./BurgerMenu.css";

const translations = {
  en: {
    menu: "Menu",
    close: "Close menu",
    account: "Account",
    listHistory: "List History",
    options: "Options",
    about: "About",
    coffee: "Buy me a coffee",
  },
  ro: {
    menu: "Meniu",
    close: "Închide meniul",
    account: "Cont",
    listHistory: "Istoric liste",
    options: "Opțiuni",
    about: "Despre",
    coffee: "Cumpără-mi o cafea",
  },
  es: {
    menu: "Menú",
    close: "Cerrar menú",
    account: "Cuenta",
    listHistory: "Historial de listas",
    options: "Opciones",
    about: "Acerca de",
    coffee: "Invítame a un café",
  },
};

function BurgerMenu({
  isOpen,
  onClose,
  language,
  onAccountClick,
  onHistoryClick,
  onOptionsClick,
  onAboutClick,
  user,
}) {
  const t = translations[language];

  useEscapeKey(isOpen, onClose);

  const handleMenuClick = (action) => {
    // Handle menu item clicks
    switch (action) {
      case "account":
        onAccountClick();
        break;
      case "history":
        onHistoryClick();
        break;
      case "options":
        onOptionsClick();
        break;
      case "about":
        onAboutClick();
        break;
      default:
        break;
    }
    onClose();
  };

  return (
    <>
      {isOpen && <div className="menu-overlay" onClick={onClose}></div>}

      <div
        className={`burger-menu${isOpen ? " burger-menu--open" : ""}`}
        role="dialog"
        aria-label={t.menu}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="burger-menu__header">
          <h2 className="burger-menu__title">{t.menu}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={t.close}
          >
            <IconClose />
          </button>
        </div>

        <div className="burger-menu__items">
          <button
            type="button"
            className="burger-menu__item"
            onClick={() => handleMenuClick("account")}
          >
            {user ? user.email : t.account}
          </button>
          <button
            type="button"
            className="burger-menu__item"
            onClick={() => handleMenuClick("history")}
          >
            {t.listHistory}
          </button>
          <button
            type="button"
            className="burger-menu__item"
            onClick={() => handleMenuClick("options")}
          >
            {t.options}
          </button>
          <button
            type="button"
            className="burger-menu__item"
            onClick={() => handleMenuClick("about")}
          >
            {t.about}
          </button>
          <div className="burger-menu__coffee">
            <a
              href="https://www.buymeacoffee.com/radut"
              target="_blank"
              rel="noopener noreferrer"
              className="ink-link burger-menu__coffee-link"
              aria-label="Buy me a coffee"
            >
              {t.coffee}
              <SketchUnderline />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

export default BurgerMenu;
