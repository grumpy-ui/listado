import { fmt } from "../i18n/inventory";
import {
  expiryLevel,
  formatDisplayDate,
  formatInventoryQuantity,
  needsRestock,
  nextStatus,
} from "../lib/inventory";
import { IconDelete, IconToList } from "./SketchIcons";

// One inventory item on a ruled line: name (opens edit), quantity, expiry
// date, a status pill that cycles Plenty -> Low -> Empty, add-to-list, delete.
// The expiry date is green after 7 days, orange from 3 to 7, red under 3,
// and "Expired" in red once it has passed.
function InventoryRow({
  item,
  text,
  now,
  onEdit,
  onSetStatus,
  onAddToList,
  onDelete,
}) {
  const qty = formatInventoryQuantity(item);
  const expiry = expiryLevel(item.expiresAt, now);
  const expiryDate = formatDisplayDate(item.expiresAt);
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
        {expiry === "expired" && (
          <span
            className="inv-row__expiry inv-row__expiry--expired"
            title={fmt(text.expiredOn, { date: expiryDate })}
          >
            {text.expired}
          </span>
        )}
        {expiry && expiry !== "expired" && (
          <span
            className={`inv-row__expiry inv-row__expiry--${expiry}`}
            title={fmt(text.expiresOn, { date: expiryDate })}
          >
            <span className="visually-hidden">{text.expires} </span>
            {expiryDate}
          </span>
        )}
      </button>

      <button
        type="button"
        className={`status-pill status-pill--${item.status}`}
        onClick={() => onSetStatus(item, nextStatus(item.status))}
        aria-label={fmt(text.changeStatus, {
          name: item.name,
          status: statusLabel,
        })}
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
