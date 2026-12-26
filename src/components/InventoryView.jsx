import { useMemo, useState } from "react";
import { fmt, getInventoryText } from "../i18n/inventory";
import { ZONES, filterInventory } from "../lib/inventory";
import {
  cacheProduct,
  createInventoryItem,
  deleteInventoryItem,
  newInventoryItemId,
  restoreInventoryItem,
  setInventoryStatus,
  updateInventoryItem,
} from "../lib/inventoryStore";
import { useOnline } from "../lib/useOnline";
import { IconBarcode, IconPlus } from "./SketchIcons";
import InventoryRow from "./InventoryRow";
import InventorySheet from "./InventorySheet";
import "./Inventory.css";

// The Inventory tab: zone filter, search, low/empty chip, the item lines and
// the add/edit sheet.
//   inventory    - { items, status, error } from useInventory
//   onAddToList  - (item) => "added" | "duplicate" | "unavailable"
//   showToast    - (toast) => void
function InventoryView({ listId, language, inventory, onAddToList, showToast, disabled }) {
  const text = getInventoryText(language);
  const online = useOnline();
  const [zone, setZone] = useState("all");
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  // null | { item: Item | null, autoScan: boolean }
  const [sheet, setSheet] = useState(null);
  const [now] = useState(() => new Date());

  const visible = useMemo(
    () => filterInventory(inventory.items, { zone, query, lowOnly }),
    [inventory.items, zone, query, lowOnly],
  );

  if (disabled) {
    return <p className="pencil inventory__empty">{text.openListFirst}</p>;
  }

  // Writes are not awaited: Firestore updates the screen at once and queues
  // them offline. Only a real failure (for example permission denied) lands here.
  const reportFailure = () => showToast({ message: text.saveFailed });

  const handleSetStatus = (item, status) => {
    setInventoryStatus(listId, item.id, status).catch(reportFailure);
  };

  const handleDelete = (item) => {
    deleteInventoryItem(listId, item.id).catch(reportFailure);
    showToast({
      message: fmt(text.deleted, { name: item.name }),
      actionLabel: text.undo,
      onAction: () => restoreInventoryItem(listId, item).catch(reportFailure),
      duration: 8000,
    });
  };

  const handleAddToList = (item) => {
    const result = onAddToList(item);
    if (result === "added") showToast({ message: fmt(text.addedToList, { name: item.name }) });
    if (result === "duplicate") showToast({ message: fmt(text.alreadyOnList, { name: item.name }) });
  };

  const handleSave = (fields, { id, cache }) => {
    const write = id
      ? updateInventoryItem(listId, id, fields)
      : createInventoryItem(listId, newInventoryItemId(listId), fields);
    write.catch(reportFailure);
    if (fields.barcode && cache) {
      cacheProduct(listId, {
        barcode: fields.barcode,
        name: fields.name,
        suggestedZone: fields.zone,
        suggestedUnit: fields.unit,
        source: cache.source,
      }).catch(() => {}); // the cache is best effort
    }
    setSheet(null);
  };

  const zoneOptions = ["all", ...ZONES];
  const hasItems = inventory.items.length > 0;

  return (
    <section className="inventory" aria-labelledby="inventory-heading">
      <h2 id="inventory-heading" className="visually-hidden">
        {text.tabInventory}
      </h2>

      <div className="inventory__actions">
        <button
          type="button"
          className="ink-button ink-button--primary"
          onClick={() => setSheet({ item: null, autoScan: false })}
        >
          <IconPlus size={20} />
          {text.addItem}
        </button>
        <button
          type="button"
          className="ink-button"
          onClick={() => setSheet({ item: null, autoScan: true })}
          aria-label={text.scanBarcode}
        >
          <IconBarcode size={20} />
          {text.scan}
        </button>
      </div>

      {!online && <p className="notice inventory__offline">{text.offlineNote}</p>}

      <div className="zone-filter" role="group" aria-label={text.zoneFilterLabel}>
        {zoneOptions.map((z) => (
          <button
            key={z}
            type="button"
            className={`zone-filter__tab${zone === z ? " zone-filter__tab--on" : ""}`}
            aria-pressed={zone === z}
            onClick={() => setZone(z)}
          >
            {z === "all" ? text.zoneAll : text[`zone_${z}`]}
          </button>
        ))}
      </div>

      <div className="inventory__search">
        <input
          type="search"
          className="ruled-input"
          placeholder={text.searchPlaceholder}
          aria-label={text.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          enterKeyHint="search"
        />
        <button
          type="button"
          className={`chip${lowOnly ? " chip--on" : ""}`}
          aria-pressed={lowOnly}
          onClick={() => setLowOnly((v) => !v)}
        >
          {text.lowOnly}
        </button>
      </div>

      {inventory.status === "error" && (
        <p className="notice" role="alert">
          {text.loadFailed}
        </p>
      )}
      {inventory.status === "loading" && (
        <p className="pencil inventory__empty">{text.loading}</p>
      )}
      {inventory.status === "ready" && !hasItems && (
        <div className="inventory__empty">
          <p className="inventory__empty-title">{text.emptyTitle}</p>
          <p className="pencil">{text.emptyHint}</p>
        </div>
      )}
      {hasItems && visible.length === 0 && (
        <p className="pencil inventory__empty">{text.noMatches}</p>
      )}

      <ul className="inventory__list">
        {visible.map((item) => (
          <InventoryRow
            key={item.id}
            item={item}
            text={text}
            now={now}
            onEdit={(i) => setSheet({ item: i, autoScan: false })}
            onSetStatus={handleSetStatus}
            onAddToList={handleAddToList}
            onDelete={handleDelete}
          />
        ))}
      </ul>

      {sheet && (
        <InventorySheet
          listId={listId}
          language={language}
          text={text}
          item={sheet.item}
          inventory={inventory.items}
          autoScan={sheet.autoScan}
          onSave={handleSave}
          onClose={() => setSheet(null)}
        />
      )}
    </section>
  );
}

export default InventoryView;
