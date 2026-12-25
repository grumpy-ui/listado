import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { subscribeToUserListsSimple } from "../lib/firestore";
import { deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { IconClose, IconDelete, SketchUnderline } from "./SketchIcons";
import { useEscapeKey } from "../lib/useEscapeKey";
import { formatShortDate, pickListDate } from "../lib/dates";
import "./ListHistory.css";

function ListHistory({ onClose, language, user }) {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const navigate = useNavigate();
  const subscriptionRef = useRef(null);

  const translations = {
    en: {
      listHistory: "List History",
      myLists: "My Lists",
      noLists: "You haven't created any lists yet.",
      createFirstList: "Create your first list!",
      newList: "New List",
      open: "Open",
      delete: "Delete",
      deleteListPrompt: "Delete this list?",
      deleteFailed: "Could not delete the list. Please try again.",
      signInPrompt: "Please sign in to view your list history.",
      yes: "Yes",
      no: "No",
      close: "Close",
      loading: "Loading...",
      items: "items",
      item: "item",
      created: "Created",
      lastModified: "Last modified",
      empty: "Empty",
      error: "Error loading lists",
    },
    ro: {
      listHistory: "Istoric liste",
      myLists: "Listele mele",
      noLists: "Nu ai creat încă nicio listă.",
      createFirstList: "Creează prima ta listă!",
      newList: "Listă nouă",
      open: "Deschide",
      delete: "Șterge",
      deleteListPrompt: "Ștergi această listă?",
      deleteFailed: "Nu am putut șterge lista. Încearcă din nou.",
      signInPrompt: "Autentifică-te pentru a vedea istoricul listelor.",
      yes: "Da",
      no: "Nu",
      close: "Închide",
      loading: "Se încarcă...",
      items: "produse",
      item: "produs",
      created: "Creată",
      lastModified: "Ultima modificare",
      empty: "Goală",
      error: "Eroare la încărcarea listelor",
    },
    es: {
      listHistory: "Historial de listas",
      myLists: "Mis listas",
      noLists: "Aún no has creado ninguna lista.",
      createFirstList: "¡Crea tu primera lista!",
      newList: "Lista nueva",
      open: "Abrir",
      delete: "Eliminar",
      deleteListPrompt: "¿Eliminar esta lista?",
      deleteFailed: "No se pudo eliminar la lista. Inténtalo de nuevo.",
      signInPrompt: "Inicia sesión para ver el historial de tus listas.",
      yes: "Sí",
      no: "No",
      close: "Cerrar",
      loading: "Cargando...",
      items: "productos",
      item: "producto",
      created: "Creada",
      lastModified: "Última modificación",
      empty: "Vacía",
      error: "Error al cargar las listas",
    },
  };

  const t = translations[language];

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    // Clean up previous subscription
    if (subscriptionRef.current) {
      try {
        subscriptionRef.current();
      } catch (error) {
        console.error("Error cleaning up previous subscription:", error);
      }
      subscriptionRef.current = null;
    }

    let unsubscribe = () => {};

    try {
      unsubscribe = subscribeToUserListsSimple(user.uid, (userLists) => {
        setLists(userLists);
        setLoading(false);
        setError("");
      });
      subscriptionRef.current = unsubscribe;
    } catch (error) {
      console.error("Error setting up subscription:", error);
      setError("Failed to load lists");
      setLoading(false);
    }

    return () => {
      try {
        if (subscriptionRef.current) {
          subscriptionRef.current();
          subscriptionRef.current = null;
        }
      } catch (error) {
        console.error("Error unsubscribing:", error);
      }
    };
  }, [user]);

  const handleViewList = (listId) => {
    navigate(`/list/${listId}`);
    onClose();
  };

  const handleDeleteList = async (listId) => {
    try {
      setDeleteError(false);
      await deleteDoc(doc(db, "shopping-lists", listId));
      // The list will be automatically removed from the state via the subscription
    } catch (error) {
      console.error("Error deleting list:", error);
      setDeleteError(true);
    }
    setConfirmingId(null);
  };
  const handleNewList = () => {
    navigate("/list/new");
    onClose();
  };
  const getItemCount = (items) => {
    if (!items || items.length === 0) return t.empty;
    const count = items.length;
    return `${count} ${count === 1 ? t.item : t.items}`;
  };

  useEscapeKey(true, onClose);

  const renderBody = () => {
    if (!user) return <p className="pencil">{t.signInPrompt}</p>;
    return (
      <>
        <button
          type="button"
          className="ink-button list-history__new"
          onClick={handleNewList}
        >
          {t.newList}
        </button>
        {deleteError && (
          <p className="notice" role="alert">
            {t.deleteFailed}
          </p>
        )}
        {loading ? (
          <p className="pencil">{t.loading}</p>
        ) : error ? (
          <p className="notice" role="alert">
            {t.error}
          </p>
        ) : lists.length === 0 ? (
          <p className="pencil">{t.noLists}</p>
        ) : (
          <ul className="index">
            {lists.map((list) => {
              const picked = pickListDate(list);
              const dateText = picked
                ? formatShortDate(picked.value, language)
                : "";
              const confirming = confirmingId === list.id;
              return (
                <li key={list.id} className="index__row">
                  <div className="index__line">
                    <button
                      type="button"
                      className="index__title"
                      onClick={() => handleViewList(list.id)}
                    >
                      {list.name || `List ${list.id.slice(-6)}`}
                    </button>
                    <span className="pencil index__count">
                      {getItemCount(list.items)}
                    </span>
                  </div>
                  {confirming ? (
                    <div className="index__line index__confirm">
                      <span className="index__prompt">
                        {t.deleteListPrompt}
                      </span>
                      <span className="index__actions">
                        <button
                          type="button"
                          className="ink-link"
                          onClick={() => setConfirmingId(null)}
                        >
                          {t.no}
                          <SketchUnderline />
                        </button>
                        <button
                          type="button"
                          className="ink-button"
                          onClick={() => handleDeleteList(list.id)}
                        >
                          {t.yes}
                        </button>
                      </span>
                    </div>
                  ) : (
                    <div className="index__line index__meta">
                      {dateText && (
                        <span className="pencil index__date">
                          {picked.kind === "created"
                            ? t.created
                            : t.lastModified}
                          : {dateText}
                        </span>
                      )}
                      <span className="index__actions">
                        <button
                          type="button"
                          className="ink-link"
                          onClick={() => handleViewList(list.id)}
                        >
                          {t.open}
                          <SketchUnderline />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={t.delete}
                          onClick={() => {
                            setDeleteError(false);
                            setConfirmingId(list.id);
                          }}
                        >
                          <IconDelete />
                        </button>
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="list-history-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet__header">
          <h2 id="list-history-title" className="sheet__title">
            {user ? t.myLists : t.listHistory}
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label={t.close}
            onClick={onClose}
          >
            <IconClose />
          </button>
        </header>
        <div className="sheet__body">{renderBody()}</div>
      </section>
    </div>
  );
}

export default ListHistory;
