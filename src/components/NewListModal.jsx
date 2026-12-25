import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createNewList } from "../lib/firestore";
import { IconClose, SketchUnderline } from "./SketchIcons";
import { useEscapeKey } from "../lib/useEscapeKey";
import "./NewListModal.css";

function NewListModal({ onClose, language, user, onListCreated }) {
  const [listName, setListName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const translations = {
    en: {
      createNewList: "Create New List",
      listName: "List Name",
      listNamePlaceholder: "Enter list name...",
      create: "Create",
      cancel: "Cancel",
      loading: "Creating...",
      error: "Please enter a list name",
      createFailed: "Failed to create list. Please try again.",
      close: "Close",
    },
    ro: {
      createNewList: "Creează listă nouă",
      listName: "Numele listei",
      listNamePlaceholder: "Introdu numele listei...",
      create: "Creează",
      cancel: "Anulează",
      loading: "Se creează...",
      error: "Te rog introdu numele listei",
      createFailed: "Crearea listei a eșuat. Încearcă din nou.",
      close: "Închide",
    },
    es: {
      createNewList: "Crear nueva lista",
      listName: "Nombre de la lista",
      listNamePlaceholder: "Ingresa el nombre de la lista...",
      create: "Crear",
      cancel: "Cancelar",
      loading: "Creando...",
      error: "Por favor ingresa el nombre de la lista",
      createFailed: "No se pudo crear la lista. Inténtalo de nuevo.",
      close: "Cerrar",
    },
  };

  const t = translations[language];

  const handleCreateList = async (e) => {
    e.preventDefault();

    if (!listName.trim()) {
      setError(t.error);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const userId = user?.uid;
      const userName = user?.email;
      const newId = await createNewList(userId, userName, listName.trim());
      onClose();
      // Notify parent that a list was created
      if (onListCreated) {
        onListCreated(newId);
      }
      // Small delay to ensure modal closes before navigation
      setTimeout(() => {
        navigate(`/list/${newId}`);
      }, 50);
    } catch (error) {
      console.error("Error creating list:", error);
      setError(t.createFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    onClose();
    navigate("/");
  };

  useEscapeKey(true, handleCancel);
  return (
    <div className="sheet-overlay" onClick={handleCancel}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-list-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet__header">
          <h2 id="new-list-title" className="sheet__title">
            {t.createNewList}
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={handleCancel}
            aria-label={t.close}
          >
            <IconClose />
          </button>
        </header>
        <form className="sheet__body new-list-form" onSubmit={handleCreateList}>
          <label htmlFor="listName">{t.listName}</label>
          <input
            className="ruled-input"
            type="text"
            id="listName"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            placeholder={t.listNamePlaceholder}
            required
            disabled={loading}
            autoFocus
          />
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}
          <div className="new-list-actions">
            <button
              type="button"
              className="ink-link"
              onClick={handleCancel}
              disabled={loading}
            >
              {t.cancel}
              <SketchUnderline />
            </button>
            <button
              type="submit"
              className="ink-button ink-button--primary"
              disabled={loading || !listName.trim()}
            >
              {loading ? t.loading : t.create}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
export default NewListModal;
