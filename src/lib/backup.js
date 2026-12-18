export const BACKUP_VERSION = 1;

export function buildBackup({ profile, subjects, slots, records, holidays }) {
  return {
    app: "unimate",
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: profile
      ? {
          name: profile.name || "",
          defaultRequirement: profile.defaultRequirement ?? 75,
          darkMode: !!profile.darkMode,
          semesterStart: profile.semesterStart || null,
          semesterEnd: profile.semesterEnd || null,
        }
      : null,
    subjects: subjects.map((s) => ({
      id: s.id,
      name: s.name,
      shortCode: s.shortCode || "",
      requirement: s.requirement ?? 75,
      active: s.active !== false,
      baseAttended: s.baseAttended ?? 0,
      baseConducted: s.baseConducted ?? 0,
      totalAssignedLectures: s.totalAssignedLectures ?? null,
    })),
    routineSlots: slots.map((s) => ({
      subject: s.subject,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      room: s.room || "",
      professor: s.professor || "",
    })),
    attendanceRecords: records.map((r) => ({
      subject: r.subject,
      date: r.date,
      startTime: r.startTime || "",
      endTime: r.endTime || "",
      status: r.status,
    })),
    holidays: holidays.map((h) => ({ date: h.date, name: h.name || "Holiday" })),
  };
}

const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = (v) => typeof v === "string" && /^\d{2}:\d{2}$/.test(v);
const STATUSES = ["present", "absent", "excused", "cancelled"];

/** Returns { ok: true, data } or { ok: false, error } — never partially applies. */
export function validateBackup(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "That file isn't a Unimate backup." };
  if (raw.app !== "unimate") return { ok: false, error: "That file isn't a Unimate backup." };
  if (!Array.isArray(raw.subjects)) return { ok: false, error: "The backup is missing its subjects list." };

  const subjectIds = new Set();
  const subjects = [];
  for (const s of raw.subjects) {
    if (!s || typeof s !== "object" || typeof s.name !== "string" || !s.name.trim()) {
      return { ok: false, error: "A subject in the backup has no name." };
    }
    subjectIds.add(s.id);
    subjects.push({
      oldId: s.id,
      name: s.name.trim(),
      shortCode: String(s.shortCode || ""),
      requirement: Math.min(100, Math.max(1, Number(s.requirement) || 75)),
      active: s.active !== false,
      baseAttended: Math.max(0, Number(s.baseAttended) || 0),
      baseConducted: Math.max(0, Number(s.baseConducted) || 0),
      totalAssignedLectures:
        s.totalAssignedLectures === null || s.totalAssignedLectures === undefined
          ? null
          : Math.max(0, Number(s.totalAssignedLectures) || 0),
    });
  }

  const slots = [];
  for (const s of raw.routineSlots || []) {
    if (!s || !subjectIds.has(s.subject)) continue;
    const day = Number(s.dayOfWeek);
    if (!Number.isInteger(day) || day < 0 || day > 6) continue;
    if (!isTime(s.startTime) || !isTime(s.endTime) || s.startTime >= s.endTime) continue;
    slots.push({
      subject: s.subject,
      dayOfWeek: day,
      startTime: s.startTime,
      endTime: s.endTime,
      room: String(s.room || ""),
      professor: String(s.professor || ""),
    });
  }

  const records = [];
  for (const r of raw.attendanceRecords || []) {
    if (!r || !subjectIds.has(r.subject) || !isDate(r.date)) continue;
    if (!STATUSES.includes(r.status)) continue;
    records.push({
      subject: r.subject,
      date: r.date,
      startTime: isTime(r.startTime) ? r.startTime : "",
      endTime: isTime(r.endTime) ? r.endTime : "",
      status: r.status,
    });
  }

  const holidays = [];
  const seen = new Set();
  for (const h of raw.holidays || []) {
    if (!h || !isDate(h.date) || seen.has(h.date)) continue;
    seen.add(h.date);
    holidays.push({ date: h.date, name: String(h.name || "Holiday") });
  }

  const profile = raw.profile && typeof raw.profile === "object" ? raw.profile : null;

  return {
    ok: true,
    data: {
      profile: profile
        ? {
            name: typeof profile.name === "string" ? profile.name : "",
            defaultRequirement: Math.min(100, Math.max(1, Number(profile.defaultRequirement) || 75)),
            darkMode: !!profile.darkMode,
            semesterStart: isDate(profile.semesterStart) ? profile.semesterStart : null,
            semesterEnd: isDate(profile.semesterEnd) ? profile.semesterEnd : null,
          }
        : null,
      subjects,
      slots,
      records,
      holidays,
    },
  };
}