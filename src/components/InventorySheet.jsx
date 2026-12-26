import { useEffect, useRef, useState } from "react";
import {
  STATUSES,
  UNIT_SUGGESTIONS,
  ZONES,
  DEFAULT_STATUS,
  DEFAULT_ZONE,
  NAME_MAX,
  UNIT_MAX,
  parseOptionalQuantity,
  validateInventoryForm,
  formatDisplayDate,
  maskDisplayDate,
  parseDisplayDate,
} from "../lib/inventory";
import { lookupBarcode } from "../services/productLookup";
import { useEscapeKey } from "../lib/useEscapeKey";
import {
  IconBarcode,
  IconCalendar,
  IconClose,
  IconMinus,
  IconPlus,
} from "./SketchIcons";
import ScannerOverlay from "./ScannerOverlay";
import "./InventorySheet.css";

const toForm = (item) => ({
  name: item?.name ?? "",
  zone: item?.zone ?? DEFAULT_ZONE,
  status: item?.status ?? DEFAULT_STATUS,
  quantity: Number.isFinite(item?.quantity) ? String(item.quantity) : "",
  unit: item?.unit ?? "",
  // Stored as yyyy-mm-dd, edited as dd/mm/yyyy.
  expiresAt: formatDisplayDate(item?.expiresAt),
  barcode: item?.barcode ?? "",
});

const hasDetails = (form) =>
  form.quantity !== "" || form.unit !== "" || form.expiresAt !== "";

function ChoiceGroup({ legend, options, value, onChange, labelFor }) {
  return (
    <fieldset className="choice-group">
      <legend className="choice-group__legend pencil">{legend}</legend>
      <div className="choice-group__options">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={`choice${value === option ? " choice--on" : ""}`}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {labelFor(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// Add / edit sheet for one inventory item, with barcode scanning built in.
//   item        - the item being edited, or null to add
//   inventory   - all items, to spot a barcode that is already tracked
//   autoScan    - open the scanner straight away
//   onSave(fields, { id, cache })  - cache: { source } when a barcode is set
function InventorySheet({
  uid,
  language,
  text,
  item,
  inventory,
  autoScan,
  onSave,
  onClose,
}) {
  const [editingId, setEditingId] = useState(item?.id ?? null);
  const [form, setForm] = useState(() => toForm(item));
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [detailsOpen, setDetailsOpen] = useState(() =>
    hasDetails(toForm(item)),
  );
  const [scannerOpen, setScannerOpen] = useState(Boolean(autoScan));
  // { status: "loading" | "found" | "cached" | "notFound" | "offline" | "tracked", product }
  const [lookup, setLookup] = useState(null);
  const lookupCode = useRef(null);
  const nameRef = useRef(null);

  useEscapeKey(!scannerOpen, onClose);

  useEffect(() => {
    if (!autoScan && !item) nameRef.current?.focus();
  }, [autoScan, item]);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const step = (delta) => {
    const parsed = parseOptionalQuantity(form.quantity);
    const current = parsed.ok && parsed.value !== null ? parsed.value : 0;
    const next = Math.max(0, Math.round((current + delta) * 100) / 100);
    set("quantity", String(next));
  };

  const handleDetected = (code) => {
    setScannerOpen(false);
    setForm((f) => ({ ...f, barcode: code }));
    setErrors((e) => ({ ...e, barcode: undefined }));

    // Already tracked: edit that item instead of creating a duplicate.
    const tracked = inventory.find(
      (i) => i.barcode === code && i.id !== editingId,
    );
    if (tracked && !editingId) {
      setEditingId(tracked.id);
      const next = toForm(tracked);
      setForm(next);
      setTouched({});
      setDetailsOpen(hasDetails(next));
      setLookup({ status: "tracked", product: null });
      return;
    }

    lookupCode.current = code;
    setLookup({ status: "loading", product: null });
    lookupBarcode(uid, code, language).then((res) => {
      if (lookupCode.current !== code) return; // a newer scan won
      setLookup(res);
      const p = res.product;
      if (!p) {
        nameRef.current?.focus();
        return;
      }
      setForm((f) => ({
        ...f,
        name: !touched.name || f.name.trim() === "" ? p.name : f.name,
        zone: !touched.zone ? p.suggestedZone : f.zone,
        unit: !touched.unit && p.suggestedUnit ? p.suggestedUnit : f.unit,
      }));
      if (p.suggestedUnit && !touched.unit) setDetailsOpen(true);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateInventoryForm(form);
    if (!result.ok) {
      setErrors(result.errors);
      if (result.errors.quantity || result.errors.expiresAt)
        setDetailsOpen(true);
      if (result.errors.name) nameRef.current?.focus();
      return;
    }
    const { fields } = result;
    let cache = null;
    if (fields.barcode) {
      const p = lookup?.product;
      const unchanged = p && p.name === fields.name;
      cache = { source: unchanged ? p.source : "manual" };
    }
    onSave(fields, { id: editingId, cache });
  };

  const removeBarcode = () => {
    lookupCode.current = null;
    setForm((f) => ({ ...f, barcode: "" }));
    setLookup(null);
  };

  const lookupMessage =
    lookup &&
    (lookup.status === "loading"
      ? text.lookingUp
      : lookup.status === "tracked"
        ? text.alreadyTracked
        : text[`lookup_${lookup.status}`]);

  return (
    <>
      <div className="sheet-overlay" onClick={onClose}>
        <section
          className="sheet inventory-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inventory-sheet-title"
          onClick={(e) => e.stopPropagation()}
        >
          <header className="sheet__header">
            <h2 id="inventory-sheet-title" className="sheet__title">
              {editingId ? text.editTitle : text.addTitle}
            </h2>
            <button
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label={text.close}
            >
              <IconClose />
            </button>
          </header>

          <form
            className="sheet__body inventory-form"
            onSubmit={handleSubmit}
            noValidate
          >
            <button
              type="button"
              className="ink-button inventory-form__scan"
              onClick={() => setScannerOpen(true)}
            >
              <IconBarcode size={20} />
              {text.scanBarcode}
            </button>

            {lookupMessage && (
              <p
                className={
                  lookup.status === "loading"
                    ? "pencil inventory-form__lookup"
                    : "notice"
                }
                role="status"
              >
                {lookupMessage}
              </p>
            )}

            <div className="inventory-form__field">
              <label htmlFor="inv-name" className="pencil">
                {text.name}
              </label>
              <input
                id="inv-name"
                ref={nameRef}
                className="ruled-input"
                type="text"
                autoComplete="off"
                maxLength={NAME_MAX}
                placeholder={text.namePlaceholder}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "inv-name-error" : undefined}
              />
              {errors.name && (
                <p id="inv-name-error" className="inventory-form__error">
                  {text[errors.name]}
                </p>
              )}
            </div>

            <ChoiceGroup
              legend={text.zone}
              options={ZONES}
              value={form.zone}
              onChange={(v) => set("zone", v)}
              labelFor={(z) => text[`zone_${z}`]}
            />
            <ChoiceGroup
              legend={text.status}
              options={STATUSES}
              value={form.status}
              onChange={(v) => set("status", v)}
              labelFor={(s) => text[`status_${s}`]}
            />

            <button
              type="button"
              className="ink-link inventory-form__toggle"
              aria-expanded={detailsOpen}
              aria-controls="inv-details"
              onClick={() => setDetailsOpen((o) => !o)}
            >
              <span className="inventory-form__toggle-label">
                {detailsOpen ? <IconMinus size={18} /> : <IconPlus size={18} />}
                {text.moreDetails}
              </span>
            </button>

            {detailsOpen && (
              <div id="inv-details" className="inventory-form__details">
                <div className="inventory-form__field">
                  <label htmlFor="inv-qty" className="pencil">
                    {text.quantity}
                  </label>
                  <div className="stepper">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => step(-1)}
                      aria-label={text.decrease}
                    >
                      <IconMinus size={20} />
                    </button>
                    <input
                      id="inv-qty"
                      className="ruled-input stepper__input"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={form.quantity}
                      onChange={(e) => set("quantity", e.target.value)}
                      aria-invalid={Boolean(errors.quantity)}
                      aria-describedby={
                        errors.quantity ? "inv-qty-error" : undefined
                      }
                    />
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => step(1)}
                      aria-label={text.increase}
                    >
                      <IconPlus size={20} />
                    </button>
                  </div>
                </div>
                <div className="inventory-form__field">
                  <label htmlFor="inv-unit" className="pencil">
                    {text.unit}
                  </label>
                  <input
                    id="inv-unit"
                    className="ruled-input"
                    type="text"
                    autoComplete="off"
                    list="inv-unit-options"
                    maxLength={UNIT_MAX}
                    value={form.unit}
                    onChange={(e) => set("unit", e.target.value)}
                  />
                  <datalist id="inv-unit-options">
                    {UNIT_SUGGESTIONS.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </div>
                <div className="inventory-form__field inventory-form__field--wide">
                  <label htmlFor="inv-expires" className="pencil">
                    {text.expires}
                  </label>
                  {/* Typed as dd/mm/yyyy (slashes added automatically). The
                      calendar icon is covered by a transparent native date
                      input, so tapping it opens the phone's date picker. */}
                  <div className="date-field">
                    <input
                      id="inv-expires"
                      className="ruled-input date-field__text"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={10}
                      placeholder={text.datePlaceholder}
                      value={form.expiresAt}
                      onChange={(e) =>
                        set("expiresAt", maskDisplayDate(e.target.value))
                      }
                      aria-invalid={Boolean(errors.expiresAt)}
                      aria-describedby={
                        errors.expiresAt ? "inv-expires-error" : undefined
                      }
                    />
                    <span className="date-field__picker">
                      <IconCalendar size={22} />
                      <input
                        type="date"
                        className="date-field__native"
                        value={parseDisplayDate(form.expiresAt) ?? ""}
                        onChange={(e) =>
                          set("expiresAt", formatDisplayDate(e.target.value))
                        }
                        onClick={(e) => {
                          try {
                            e.currentTarget.showPicker?.();
                          } catch {
                            // Not supported: the browser opens its own picker.
                          }
                        }}
                        aria-label={text.pickDate}
                      />
                    </span>
                  </div>
                </div>
                {errors.quantity && (
                  <p
                    id="inv-qty-error"
                    className="inventory-form__error inventory-form__field--wide"
                  >
                    {text[errors.quantity]}
                  </p>
                )}
                {errors.expiresAt && (
                  <p
                    id="inv-expires-error"
                    className="inventory-form__error inventory-form__field--wide"
                  >
                    {text[errors.expiresAt]}
                  </p>
                )}
              </div>
            )}

            {form.barcode && (
              <p className="inventory-form__barcode pencil">
                <span>
                  {text.barcode}:{" "}
                  <span className="inventory-form__code">{form.barcode}</span>
                </span>
                <button
                  type="button"
                  className="icon-button"
                  onClick={removeBarcode}
                  aria-label={text.removeBarcode}
                >
                  <IconClose size={18} />
                </button>
              </p>
            )}

            <div className="inventory-form__actions">
              <button type="button" className="ink-link" onClick={onClose}>
                {text.cancel}
              </button>
              <button type="submit" className="ink-button ink-button--primary">
                {text.save}
              </button>
            </div>
          </form>
        </section>
      </div>

      {scannerOpen && (
        <ScannerOverlay
          text={text}
          onDetected={handleDetected}
          onTypeName={() => {
            setScannerOpen(false);
            setTimeout(() => nameRef.current?.focus(), 0);
          }}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </>
  );
}

export default InventorySheet;
