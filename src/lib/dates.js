// Presentation helpers for list dates.
const LOCALES = { en: "en-US", ro: "ro-RO", es: "es-ES" };

// Firestore Timestamp | Date | string | number -> Date, or null if invalid.
export function toDate(value) {
  if (value === null || value === undefined) return null;
  let date;
  if (typeof value === "object" && typeof value.toDate === "function") {
    date = value.toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string" || typeof value === "number") {
    date = new Date(value);
  } else {
    return null;
  }
  return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
}

// Day + short month + 24h time; adds the year when it differs from `now`.
export function formatShortDate(value, language, now = new Date()) {
  const date = toDate(value);
  if (!date) return "";
  const options = {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };
  if (date.getFullYear() !== now.getFullYear()) options.year = "numeric";
  return new Intl.DateTimeFormat(LOCALES[language] || LOCALES.en, options).format(date);
}

// Prefers updatedAt, falls back to createdAt, else null.
export function pickListDate(list) {
  if (list?.updatedAt) return { kind: "modified", value: list.updatedAt };
  if (list?.createdAt) return { kind: "created", value: list.createdAt };
  return null;
}
