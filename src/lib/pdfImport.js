import { normalizeTime } from "@/lib/dateUtils";

export const DAY_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sun: 0,
  mon: 1,
  tue: 2,
  tues: 2,
  wed: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  fri: 5,
  sat: 6,
};

const BREAK_PATTERN = /^(break|lunch|recess|assembly|interval|snack|tea|free|free\s*period|games?|library|ncc|nss|mentor\s*period|—|-|–)$/i;

export function isBreakLike(name) {
  const clean = String(name || "").trim();
  if (!clean) return true;
  if (BREAK_PATTERN.test(clean)) return true;
  return /^(break|lunch|recess|assembly)\b/i.test(clean);
}

export function cleanSlots(rawSlots) {
  const seen = new Set();
  const cleaned = [];

  (Array.isArray(rawSlots) ? rawSlots : []).forEach((raw) => {
    if (!raw) return;
    const dayKey = String(raw.day || "").trim().toLowerCase();
    const dayOfWeek = DAY_INDEX[dayKey];
    if (dayOfWeek === undefined) return;

    const startTime = normalizeTime(raw.start);
    const endTime = normalizeTime(raw.end);
    if (!startTime || !endTime) return;
    if (startTime >= endTime) return;

    const name = String(raw.subject_name || raw.subject || "").trim();
    if (!name || isBreakLike(name)) return;

    const key = `${dayOfWeek}|${startTime}|${name.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);

    cleaned.push({
      dayOfWeek,
      startTime,
      endTime,
      name,
      code: String(raw.subject_code || "").trim(),
      room: String(raw.room || "").trim(),
      professor: String(raw.professor || "").trim(),
      department: String(raw.department || "").trim(),
      section: String(raw.section || "").trim(),
    });
  });

  return cleaned.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
}

export function groupSlots(slots) {
  const map = new Map();
  slots.forEach((slot) => {
    const key = slot.name.toLowerCase();
    if (!map.has(key)) {
      map.set(key, { id: key, name: slot.name, code: slot.code || "", slots: [] });
    }
    const group = map.get(key);
    group.slots.push(slot);
    if (!group.code && slot.code) group.code = slot.code;
  });
  return Array.from(map.values());
}

// "Section - A", "SEC A", "dept. of CSE" → comparable tokens.
const groupKey = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/\b(section|sec|dept|department|branch|semester|sem)\b/g, "")
    .replace(/[^a-z0-9]/g, "");

export function slotMatchesGroup(slot, department, section) {
  const wantDept = groupKey(department);
  const wantSection = groupKey(section);
  if (!wantDept && !wantSection) return true;

  const slotDept = groupKey(slot.department);
  const slotSection = groupKey(slot.section);
  // The PDF didn't label this row — keep it rather than lose a real class.
  if (!slotDept && !slotSection) return true;

  const deptOk = !wantDept || !slotDept || slotDept.includes(wantDept) || wantDept.includes(slotDept);
  const sectionOk = !wantSection || !slotSection || slotSection === wantSection;
  return deptOk && sectionOk;
}

export function filterSlotsByGroup(slots, department, section) {
  return (Array.isArray(slots) ? slots : []).filter((slot) => slotMatchesGroup(slot, department, section));
}

export function cleanHolidays(rawHolidays) {
  const seen = new Set();
  const out = [];
  (Array.isArray(rawHolidays) ? rawHolidays : []).forEach((item) => {
    const date = String(item?.date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    if (seen.has(date)) return;
    seen.add(date);
    out.push({ date, name: String(item?.name || "Holiday").trim().slice(0, 120) });
  });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function cleanSemesterDate(value) {
  const text = String(value || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}