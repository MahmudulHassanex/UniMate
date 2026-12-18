export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(value) {
  if (typeof value !== "string") return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(date, amount) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + amount);
  return next;
}

export function normalizeTime(value) {
  if (value === null || value === undefined) return null;
  let text = String(value).trim().toLowerCase();
  if (!text) return null;
  const meridiem = text.match(/(am|pm)/);
  text = text.replace(/(am|pm)/g, "").replace(/\s+/g, "");
  const match = text.match(/^(\d{1,2})(?:[:.](\d{1,2}))?$/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] || 0);
  if (meridiem) {
    if (meridiem[1] === "pm" && hours < 12) hours += 12;
    if (meridiem[1] === "am" && hours === 12) hours = 0;
  }
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatTime(value) {
  const normalized = normalizeTime(value);
  if (!normalized) return "";
  const [h, m] = normalized.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function timeToMinutes(value) {
  const normalized = normalizeTime(value);
  if (!normalized) return 0;
  const [h, m] = normalized.split(":").map(Number);
  return h * 60 + m;
}

export function monthLabel(year, month) {
  return new Date(year, month, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(start, i);
    return {
      iso: toISODate(date),
      day: date.getDate(),
      weekday: date.getDay(),
      inMonth: date.getMonth() === month,
    };
  });
}

export function formatDateLong(iso) {
  const d = parseISODate(iso);
  if (!d) return iso || "";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

export function formatDateShort(iso) {
  const d = parseISODate(iso);
  if (!d) return iso || "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function formatDateRange(startISO, endISO) {
  const s = parseISODate(startISO);
  const e = parseISODate(endISO);
  if (!s || !e) return "Not set";
  const fmt = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${fmt(s)} – ${fmt(e)}`;
}

export function eachDate(startISO, endISO, callback) {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end || start > end) return;
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 400) {
    callback(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
}

export function greetingFor(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}