import { useCallback, useEffect, useState } from "react";
import { useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createNewList,
  subscribeToList,
  applyItemsOperation,
} from "./lib/firestore";
import {
  parseQuantity,
  addItem as addItemOp,
  toggleItem as toggleItemOp,
  removeItem as removeItemOp,
  formatItemLabel,
  formatItemQuantity,
  createItem,
} from "./lib/items";
import { copyText } from "./lib/clipboard";
import { detectSignOut, buildListUrl } from "./lib/session";
import InstallPrompt from "./components/InstallPrompt";
import UpdatePrompt from "./components/UpdatePrompt";
import NotebookTabs from "./components/NotebookTabs";
import InventoryView from "./components/InventoryView";
import Toast from "./components/Toast";
import { useInventory } from "./lib/useInventory";
import { useLatestUserList } from "./lib/useLatestUserList";
import { restockFromShopping } from "./lib/inventoryStore";
import { countRestock, findOpenShoppingItem } from "./lib/inventory";
import { fmt, getInventoryText } from "./i18n/inventory";
import { onAuthStateChange, initializeAuth, checkAuthSetup } from "./lib/auth";
import Account from "./components/Account";
import ListHistory from "./components/ListHistory";
import NewListModal from "./components/NewListModal";
import Options from "./components/Options";
import About from "./components/About";
import BurgerMenu from "./components/BurgerMenu";
import LanguageSwitcher from "./components/LanguageSwitcher";
import {
  IconMenu,
  IconNewList,
  IconShare,
  IconDelete,
  IconCheckbox,
  SketchUnderline,
} from "./components/SketchIcons";
// import { Analytics } from "@vercel/analytics/next"
import "./App.css";

function App() {
  const [quantity, setQuantity] = useState("");
  const [items, setItems] = useState([]);
  const [input, setInput] = useState("");
  const [unit, setUnit] = useState("");
  const params = useParams();
  const { id } = params;
  // /list/:id/inventory shows the Inventory tab; anything else the list.
  const view = params["*"] === "inventory" ? "inventory" : "list";
  const navigate = useNavigate();
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [showListHistory, setShowListHistory] = useState(false);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [user, setUser] = useState(null);
  const [currentList, setCurrentList] = useState(null);
  const [justCreatedList, setJustCreatedList] = useState(false);
  const shareRef = useRef();
  const creatingRef = useRef(false);
  // Last user reported by auth; undefined until the first event.
  const prevUserRef = useRef(undefined);
  // Latest navigate for the mount-only auth effect.
  const navigateRef = useRef(navigate);
  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);
  // null | "notFound" | "createFailed" | "saveFailed" | "loadFailed" | "invalidQuantity"
  const [listError, setListError] = useState(null);

  // Household inventory: one per signed-in user, the same on every list.
  // Signed-out visitors see a sign-in prompt on the Inventory tab.
  const uid = user?.uid ?? null;
  const inventory = useInventory(uid);
  // The list on screen, if it exists ("Add to list" target, restock source).
  const openListId = id && id !== "new" && listError !== "notFound" ? id : null;
  // Signed in on the welcome screen (/list/new): "Add to list" goes to the
  // user's most recently edited list.
  const onWelcome = Boolean(user) && id === "new";
  const latestList = useLatestUserList(uid, onWelcome);
  const inventoryItemsRef = useRef(inventory.items);
  useEffect(() => {
    inventoryItemsRef.current = inventory.items;
  }, [inventory.items]);

  // One non-blocking toast at a time; see components/Toast.jsx.
  const [toast, setToast] = useState(null);
  const showToast = useCallback((next) => {
    setToast({ ...next, id: `${Date.now()}-${Math.random()}` });
  }, []);
  const dismissToast = useCallback((toastId) => {
    setToast((current) => (current?.id === toastId ? null : current));
  }, []);

  const translations = {
    en: {
      title: "Shopping List",
      placeholder: "Add item...",
      share: "Share",
      newList: "New List",
      linkAlert: "Link copied to clipboard",
      qtyPlaceholder: "Qty",
      unitPlaceholder: "Unit",
      add: "Add",
      copyLink: "Copy Link",
      coffee: "Buy me a coffee",
      createNewList: "Create New List",
      listName: "List Name",
      listNamePlaceholder: "Enter list name...",
      create: "Create",
      welcomeMessage: "Welcome! Create a new list to get started.",
      noListSelected:
        "Please select a list from your history or create a new one.",
      listNotFound: "List not found",
      createFailed: "Could not create the list",
      saveFailed: "Could not save changes",
      loadFailed: "Could not load the list",
      retry: "Retry",
      invalidQuantity: "Quantity must be a positive whole number",
      copyFailed: "Failed to copy link",
      openMenu: "Open menu",
      deleteItem: "Delete item",
      language: "Language",
    },
    ro: {
      title: "Lista de cumpărături",
      placeholder: "Adaugă produs...",
      share: "Trimite",
      newList: "Listă Nouă",
      linkAlert: "Link copiat in clipboard",
      qtyPlaceholder: "Cant.",
      unitPlaceholder: "Unitate",
      add: "Adaugă",
      copyLink: "Copiază linkul",
      coffee: "Cumpără-mi o cafea",
      createNewList: "Creează listă nouă",
      listName: "Numele listei",
      listNamePlaceholder: "Introdu numele listei...",
      create: "Creează",
      welcomeMessage: "Bun venit! Creează o listă nouă pentru a începe.",
      noListSelected:
        "Te rog selectează o listă din istoric sau creează una nouă.",
      listNotFound: "Lista nu a fost găsită",
      createFailed: "Nu s-a putut crea lista",
      saveFailed: "Nu s-au putut salva modificările",
      loadFailed: "Nu s-a putut încărca lista",
      retry: "Reîncearcă",
      invalidQuantity: "Cantitatea trebuie să fie un număr întreg pozitiv",
      copyFailed: "Nu s-a putut copia linkul",
      openMenu: "Deschide meniul",
      deleteItem: "Șterge produsul",
      language: "Limbă",
    },
    es: {
      title: "Lista de compras",
      placeholder: "Agregar producto...",
      share: "Compartir",
      newList: "Lista Nueva",
      linkAlert: "Enlace copiado al portapapeles",
      qtyPlaceholder: "Cant.",
      unitPlaceholder: "Unidad",
      add: "Añadir",
      copyLink: "Copiar enlace",
      coffee: "Invítame a un café",
      createNewList: "Crear nueva lista",
      listName: "Nombre de la lista",
      listNamePlaceholder: "Ingresa el nombre de la lista...",
      create: "Crear",
      welcomeMessage: "¡Bienvenido! Crea una nueva lista para comenzar.",
      noListSelected:
        "Por favor selecciona una lista de tu historial o crea una nueva.",
      listNotFound: "Lista no encontrada",
      createFailed: "No se pudo crear la lista",
      saveFailed: "No se pudieron guardar los cambios",
      loadFailed: "No se pudo cargar la lista",
      retry: "Reintentar",
      invalidQuantity: "La cantidad debe ser un número entero positivo",
      copyFailed: "No se pudo copiar el enlace",
      openMenu: "Abrir menú",
      deleteItem: "Eliminar producto",
      language: "Idioma",
    },
  };

  const [language, setLanguage] = useState("en");
  const t = translations[language];

  // Inside your component
  // useEffect(() => {
  //   const existing = document.getElementById("bmc-wjs");
  //   if (existing) return; // Prevent multiple injections

  //   const script = document.createElement("script");
  //   script.id = "bmc-wjs";
  //   script.src = "https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js";
  //   script.setAttribute("data-name", "BMC-Widget");
  //   script.setAttribute("data-id", "radut");
  //   script.setAttribute("data-description", "Support me on Buy me a coffee!");
  //   script.setAttribute("data-message", "Buy me a coffee");
  //   script.setAttribute("data-color", "#5F7FFF");
  //   script.setAttribute("data-position", "Right");
  //   script.setAttribute("data-x_margin", "18");
  //   script.setAttribute("data-y_margin", "18");
  //   script.async = true;

  //   document.body.appendChild(script);

  //   return () => {
  //     const script = document.getElementById("bmc-wjs");
  //     if (script) script.remove();
  //   };
  // }, []);

  useEffect(() => {
    // Run diagnostic to check authentication setup
    checkAuthSetup();

    // Initialize authentication and handle any pending redirects
    const initializeAuthentication = async () => {
      try {
        const { user: redirectUser, error } = await initializeAuth();
        if (redirectUser) {
          console.log("Successfully authenticated via redirect:", redirectUser);
          setUser(redirectUser);
        } else if (error) {
          console.error("Authentication initialization error:", error);
        }
      } catch (error) {
        console.error("Error initializing authentication:", error);
      }
    };

    initializeAuthentication();

    // Listen to authentication state changes
    const unsubscribeAuth = onAuthStateChange((user) => {
      console.log("Auth state changed:", user ? user.email : "No user");
      const signedOut = detectSignOut(prevUserRef.current, user);
      prevUserRef.current = user;
      setUser(user);

      // Only a real sign-out starts a new anonymous list. The first "no user"
      // event on page load must leave the current (possibly shared) list alone.
      if (signedOut) {
        setCurrentList(null);
        setItems([]);
        // The /list/new route creates the list and navigates to it.
        navigateRef.current("/list/new");
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Load saved theme and font settings
  useEffect(() => {
    const savedDarkMode = localStorage.getItem("darkMode") === "true";
    const savedFont = localStorage.getItem("selectedFont") || "patrick-hand";

    // Apply saved settings
    if (savedDarkMode) {
      document.body.classList.add("theme-dark");
    } else {
      document.body.classList.remove("theme-dark");
    }

    document.body.classList.remove(
      "font-patrick-hand",
      "font-roboto",
      "font-open-sans",
      "font-lato",
      "font-montserrat",
    );
    document.body.classList.add(`font-${savedFont}`);
  }, []);

  // Redirect logged-in users to "new" route if they don't have access to the current list
  useEffect(() => {
    // Only redirect logged-in users who don't have access to the current list
    // Ownership is read from the list data itself, not from a flag set by the
    // subscription: when the list loads before sign-in is restored, that flag
    // is stale for a moment and wrongly sent owners to the welcome screen.
    if (
      user &&
      id &&
      id !== "new" &&
      currentList &&
      currentList.id === id &&
      currentList.userId !== user.uid &&
      !justCreatedList
    ) {
      // Logged-in user doesn't have access to this list
      // Redirect to "new" route
      navigate("/list/new");
    }
  }, [user, id, navigate, currentList, justCreatedList]);

  // Reset justCreatedList flag when user changes or when on "new" route
  useEffect(() => {
    if (!user || id === "new") {
      setJustCreatedList(false);
    }
  }, [user, id]);

  const startCreate = () => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    setListError(null);
    createNewList()
      .then((newId) => {
        navigate(`/list/${newId}`);
      })
      .catch(() => {
        creatingRef.current = false;
        setListError("createFailed");
      });
  };

  useEffect(() => {
    if (!id) return;

    if (id === "new") {
      // For logged-in users, just stay on the "new" route to show welcome state
      if (user) {
        setItems([]);
        setInput("");
        setQuantity("");
        setUnit("");
        setCurrentList(null);
        return;
      }
      // For non-logged-in users, create anonymous list (guarded against
      // StrictMode double invocation)
      startCreate();
      return;
    }

    creatingRef.current = false;
    setListError((e) => (e === "notFound" || e === "loadFailed" ? null : e));

    let unsubscribe = () => {};

    try {
      unsubscribe = subscribeToList(
        id,
        (data) => {
          setItems(data.items || []);
          setCurrentList(data);
          setListError((e) =>
            e === "notFound" || e === "loadFailed" ? null : e,
          );

        },
        () => {
          setItems([]);
          setCurrentList(null);
          setListError("notFound");
        },
        () => {
          setListError("loadFailed");
        },
      );
    } catch (error) {
      console.error("Error setting up list subscription:", error);
      setItems([]);
      setCurrentList(null);
    }

    return () => {
      try {
        unsubscribe();
      } catch (error) {
        console.error("Error unsubscribing from list:", error);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate, user]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (shareRef.current && !shareRef.current.contains(e.target)) {
        setShowShareOptions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const isNotFoundError = (err) =>
    err?.name === "ListNotFoundError" ||
    err?.constructor?.name === "ListNotFoundError";

  // Optimistic local update with the pure op, then persist against the latest
  // stored items. Never writes when the list is known to be missing.
  const runOperation = async (op) => {
    if (listError === "notFound") return;
    const prev = items;
    const optimistic = op(prev);
    setItems(optimistic);
    try {
      const result = await applyItemsOperation(id, op);
      if (Array.isArray(result)) setItems(result);
    } catch (err) {
      if (isNotFoundError(err)) {
        setItems([]);
        setListError("notFound");
      } else {
        setItems((cur) => (cur === optimistic ? prev : cur));
        setListError("saveFailed");
      }
    }
  };

  const addItem = () => {
    if (listError === "notFound") return;
    if (input.trim() === "") return;
    const parsed = parseQuantity(quantity);
    if (!parsed.ok) {
      setListError("invalidQuantity");
      return;
    }
    const newItem = createItem({
      text: input.trim(),
      quantity: parsed.value,
      unit: unit.trim(),
    });
    setListError((e) =>
      e === "invalidQuantity" || e === "saveFailed" ? null : e,
    );
    runOperation((current) => addItemOp(current, newItem));

    setInput("");
    setQuantity("");
    setUnit("");
  };

  const invText = getInventoryText(language);

  // Checked off -> offer to record it in the inventory (non-blocking).
  const offerRestock = (shoppingItem) => {
    if (!uid) return; // the inventory needs a signed-in user
    const ownerId = uid;
    const name = shoppingItem.text;
    showToast({
      message: fmt(invText.addToInventoryPrompt, { name }),
      actionLabel: invText.yes,
      duration: 7000,
      onAction: () => {
        const { result, write } = restockFromShopping(
          ownerId,
          inventoryItemsRef.current,
          shoppingItem,
        );
        write.catch(() => showToast({ message: invText.saveFailed }));
        showToast({
          message: fmt(
            result === "created" ? invText.restockedNew : invText.restocked,
            { name },
          ),
        });
      },
    });
  };

  const toggleItem = (itemId) => {
    const before = items.find((item) => item.id === itemId);
    runOperation((current) => toggleItemOp(current, itemId));
    if (before && !before.bought) offerRestock(before);
  };

  // Inventory "Add to list": adds to the list on screen, or on the welcome
  // screen to the user's most recently edited list. Skips names that are
  // already unchecked on that list, checked against the latest stored items.
  // Resolves to { result: "added" | "duplicate" | "noList" | "failed", listName? }.
  const addFromInventory = async (inventoryItem) => {
    const name = inventoryItem.name;
    const newItem = createItem({ text: name, quantity: 1, unit: "" });

    if (openListId) {
      if (findOpenShoppingItem(items, name)) return { result: "duplicate" };
      runOperation((current) =>
        findOpenShoppingItem(current, name)
          ? current
          : addItemOp(current, newItem),
      );
      return { result: "added" };
    }

    const targetId = onWelcome ? latestList.listId : null;
    if (!targetId) return { result: "noList" };
    let duplicate = false;
    try {
      await applyItemsOperation(targetId, (current) => {
        duplicate = Boolean(findOpenShoppingItem(current, name));
        return duplicate ? current : addItemOp(current, newItem);
      });
    } catch {
      return { result: "failed" };
    }
    return {
      result: duplicate ? "duplicate" : "added",
      listName: latestList.listName || undefined,
    };
  };

  const handleDeleteItem = (itemId) => {
    runOperation((current) => removeItemOp(current, itemId));
  };

  // Share the list on screen (route ID), never whatever the address bar says.
  const url =
    id && id !== "new"
      ? buildListUrl(window.location.origin, id)
      : window.location.href;
  const encodedUrl = encodeURIComponent(url);

  const shareOptions = {
    whatsapp: `https://wa.me/?text=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}`,
    sms: `sms:?body=${encodedUrl}`,
  };

  const copyToClipboard = async () => {
    const ok = await copyText(url);
    alert(ok ? t.linkAlert : t.copyFailed);
  };

  const handleNewList = () => {
    // For logged-in users, show the new list modal
    if (user) {
      setShowNewListModal(true);
      return;
    }
    // For non-logged-in users, create anonymous list
    if (creatingRef.current) return;
    creatingRef.current = true;
    setListError(null);
    createNewList()
      .then((newId) => {
        creatingRef.current = false;
        navigate(`/list/${newId}`);
        setItems([]);
        setInput("");
      })
      .catch(() => {
        creatingRef.current = false;
        setListError("createFailed");
      });
  };

  const handleRetry = () => {
    creatingRef.current = false;
    startCreate();
  };

  const errorMessages = {
    notFound: t.listNotFound,
    createFailed: t.createFailed,
    saveFailed: t.saveFailed,
    loadFailed: t.loadFailed,
    invalidQuantity: t.invalidQuantity,
  };
  const missing = listError === "notFound";

  return (
    <div className="app">
      <header className="page-header">
        <LanguageSwitcher
          language={language}
          onChange={setLanguage}
          label={t.language}
        />
        <h1
          className={`page-title${
            currentList?.name ? " page-title--custom" : ""
          }`}
        >
          <span className="page-title__text">
            {currentList?.name || t.title}
          </span>
          <SketchUnderline className="page-title__underline" />
        </h1>
        <button
          type="button"
          className="icon-button"
          onClick={() => setIsMenuOpen(true)}
          aria-label={t.openMenu}
        >
          <IconMenu />
        </button>
      </header>

      <BurgerMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        language={language}
        onAccountClick={() => setShowAccount(true)}
        onHistoryClick={() => setShowListHistory(true)}
        onOptionsClick={() => setShowOptions(true)}
        onAboutClick={() => setShowAbout(true)}
        user={user}
      />

      {/* Account Component */}
      {showAccount && (
        <Account onClose={() => setShowAccount(false)} language={language} />
      )}

      {/* List History Component */}
      {showListHistory && (
        <ListHistory
          onClose={() => setShowListHistory(false)}
          language={language}
          user={user}
        />
      )}

      {/* New List Modal */}
      {showNewListModal && (
        <NewListModal
          onClose={() => setShowNewListModal(false)}
          language={language}
          user={user}
          onListCreated={(newId) => {
            console.log("New list created with ID:", newId);
            setJustCreatedList(true);
            // Reset the flag after a short delay
            setTimeout(() => setJustCreatedList(false), 2000);
          }}
        />
      )}

      {/* Options Component */}
      {showOptions && (
        <Options onClose={() => setShowOptions(false)} language={language} />
      )}

      {/* About Component */}
      {showAbout && (
        <About onClose={() => setShowAbout(false)} language={language} />
      )}

      <main className="paper">
        {((id && id !== "new") || onWelcome) && (
          <NotebookTabs
            listHref={`/list/${encodeURIComponent(id)}`}
            inventoryHref={`/list/${encodeURIComponent(id)}/inventory`}
            text={invText}
            restockCount={countRestock(inventory.items)}
          />
        )}
        <UpdatePrompt language={language} />
        <InstallPrompt language={language} />
        {listError && (
          <div className="notice" role="alert">
            <span>{errorMessages[listError]}</span>
            {listError === "createFailed" && (
              <button type="button" className="ink-link" onClick={handleRetry}>
                {t.retry}
                <SketchUnderline />
              </button>
            )}
            {missing && (
              <button
                type="button"
                className="ink-link"
                onClick={handleNewList}
              >
                {t.newList}
                <SketchUnderline />
              </button>
            )}
          </div>
        )}

        {/* Show different content based on user state and list selection */}
        {view === "inventory" ? (
          <InventoryView
            uid={uid}
            language={language}
            inventory={inventory}
            onAddToList={addFromInventory}
            onSignIn={() => setShowAccount(true)}
            showToast={showToast}
          />
        ) : user && id === "new" ? (
          // Logged in user on the "new" route - show welcome state
          <div className="welcome-state">
            <p className="welcome-message pencil">{t.welcomeMessage}</p>
            <button
              type="button"
              className="ink-button ink-button--primary"
              onClick={() => setShowNewListModal(true)}
            >
              {t.createNewList}
            </button>
          </div>
        ) : (
          // User has a list selected or is not logged in
          <>
            <div className="action-row">
              <button
                type="button"
                className="ink-button"
                onClick={handleNewList}
              >
                <IconNewList size={20} />
                {t.newList}
              </button>
              <div className="share-wrapper" ref={shareRef}>
                <button
                  type="button"
                  className="ink-button"
                  aria-expanded={showShareOptions}
                  onClick={() => setShowShareOptions(!showShareOptions)}
                >
                  <IconShare size={20} />
                  {t.share}
                </button>

                {showShareOptions && (
                  <div className="share-options">
                    <button type="button" onClick={copyToClipboard}>
                      {t.copyLink}
                    </button>
                    <a
                      href={shareOptions.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={shareOptions.telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Telegram
                    </a>
                    <a href={shareOptions.sms}>SMS</a>
                  </div>
                )}
              </div>
            </div>

            <div className="add-bar">
              <input
                type="text"
                placeholder={t.placeholder}
                aria-label={t.placeholder}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addItem()}
                className="ruled-input"
                disabled={missing}
              />

              <div className="add-bar__row">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder={t.qtyPlaceholder}
                  aria-label={t.qtyPlaceholder}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addItem()}
                  className="ruled-input add-bar__qty"
                  disabled={missing}
                />
                <input
                  type="text"
                  placeholder={t.unitPlaceholder}
                  aria-label={t.unitPlaceholder}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addItem()}
                  className="ruled-input add-bar__unit"
                  disabled={missing}
                />
                <button
                  type="button"
                  className="ink-button ink-button--primary"
                  onClick={addItem}
                  disabled={missing}
                >
                  {t.add}
                </button>
              </div>
            </div>

            <ul className="list">
              {items.map((item) => {
                const qty = formatItemQuantity(item);
                return (
                  <li
                    key={item.id}
                    className={`item${item.bought ? " item--bought" : ""}`}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.bought}
                      aria-label={formatItemLabel(item)}
                      className="item__toggle"
                      onClick={() => toggleItem(item.id)}
                    >
                      <IconCheckbox
                        checked={item.bought}
                        className="item__box"
                      />
                      <span className="item__name">
                        {item.text}
                        <span className="item__strike" aria-hidden="true">
                          <span className="item__strike-ink">{item.text}</span>
                        </span>
                      </span>
                      {qty && <span className="item__qty pencil">{qty}</span>}
                    </button>
                    <button
                      type="button"
                      className="icon-button item__delete pencil"
                      aria-label={t.deleteItem}
                      onClick={() => handleDeleteItem(item.id)}
                    >
                      <IconDelete size={20} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>

      <Toast
        toast={toast}
        onDismiss={dismissToast}
        dismissLabel={invText.dismiss}
      />
    </div>
  );
}

export default App;
