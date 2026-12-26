import { fmt } from "../i18n/inventory";
import {
  formatInventoryQuantity,
  freshness,
  needsRestock,
  nextStatus,
} from "../lib/inventory";
import { IconDelete, IconToList } from "./SketchIcons";

// One inventory item on a ruled line: name (opens edit), quantity, freshness,
// a status pill that cycles Plenty -> Low -> Empty, add-to-list, and delete.
function InventoryRow({ item, text, now, onEdit, onSetStatus, onAddToList, onDelete }) {
  const qty = formatInventoryQuantity(item);
  const fresh = freshness(item.expiresAt, now);
  const restock = needsRestock(item);
  const statusLabel = text[`status_${item.status}`];

  return (
    <li className={`inv-row inv-row--${item.status}`}>
      <button
        type="button"
        className="inv-row__main"
        onClick={() => onEdit(item)}
        title={fmt(text.editItem, { name: item.name })}
      >
        <span className="inv-row__name">{item.name}</span>
        {qty && <span className="inv-row__qty pencil">{qty}</span>}
        {fresh && (
          <span
            className={`inv-row__fresh inv-row__fresh--${fresh}`}
            title={fmt(text.expiresOn, { date: item.expiresAt })}
          >
            {text[`fresh_${fresh}`]}
          </span>
        )}
      </button>

      <button
        type="button"
        className={`status-pill status-pill--${item.status}`}
        onClick={() => onSetStatus(item, nextStatus(item.status))}
        aria-label={fmt(text.changeStatus, { name: item.name, status: statusLabel })}
      >
        {statusLabel}
      </button>

      <button
        type="button"
        className={`icon-button inv-row__to-list${restock ? " inv-row__to-list--urgent" : ""}`}
        onClick={() => onAddToList(item)}
        aria-label={fmt(text.addToList, { name: item.name })}
      >
        <IconToList size={22} />
      </button>

      <button
        type="button"
        className="icon-button inv-row__delete pencil"
        onClick={() => onDelete(item)}
        aria-label={fmt(text.deleteItem, { name: item.name })}
      >
        <IconDelete size={20} />
      </button>
    </li>
  );
}

export default InventoryRow;
