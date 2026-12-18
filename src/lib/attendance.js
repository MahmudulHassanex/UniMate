import { addDays, eachDate, parseISODate, timeToMinutes, toISODate } from "@/lib/dateUtils";

export function buildHolidaySet(holidays) {
  return new Set((holidays || []).map((h) => h.date));
}

export function sortedSlotsForDay(slots, weekday) {
  return slots
    .filter((s) => Number(s.dayOfWeek) === weekday)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
}

export function nextOccurrenceOfWeekday(weekday, from = new Date()) {
  const diff = (Number(weekday) - from.getDay() + 7) % 7;
  return addDays(from, diff);
}

/** All scheduled classes for one subject between two dates, holidays excluded. */
export function countSemesterLectures({ subjectId, slots, startISO, endISO, holidaySet }) {
  const relevant = slots.filter((s) => s.subject === subjectId);
  if (!relevant.length) return 0;
  let total = 0;
  eachDate(startISO, endISO, (date) => {
    if (holidaySet.has(toISODate(date))) return;
    const weekday = date.getDay();
    total += relevant.filter((s) => Number(s.dayOfWeek) === weekday).length;
  });
  return total;
}

/**
 * Classes still ahead for one subject: today → semester end, holidays and
 * cancelled classes excluded. Today counts only classes not yet marked.
 */
export function countLecturesLeft({
  subjectId,
  slots,
  startISO,
  endISO,
  holidaySet,
  markedTodayKeys,
  cancelledKeys,
  today = new Date(),
}) {
  const relevant = slots.filter((s) => s.subject === subjectId);
  if (!relevant.length || !endISO) return 0;
  const todayStr = toISODate(today);
  let total = 0;
  eachDate(todayStr, endISO, (date) => {
    const iso = toISODate(date);
    if (holidaySet.has(iso)) return;
    if (startISO && iso < startISO) return;
    const weekday = date.getDay();
    relevant.forEach((slot) => {
      if (Number(slot.dayOfWeek) !== weekday) return;
      if (cancelledKeys?.has(`${iso}|${slot.startTime}`)) return;
      if (iso === todayStr && markedTodayKeys?.has(slot.startTime)) return;
      total += 1;
    });
  });
  return total;
}

/**
 * Per-subject semester attendance.
 *
 * The college checks each subject once, at the end of the semester, out of all
 * of that subject's lectures — so every number here is scoped to one subject
 * and its own requirement percentage.
 */
export function computeStats(subject, records, options = {}) {
  const { slots = [], semesterStart, semesterEnd, holidaySet = new Set(), today = new Date() } = options;

  const mine = records.filter((r) => r.subject === subject.id);
  const byStatus = (status) => mine.filter((r) => r.status === status).length;
  const present = byStatus("present");
  const absent = byStatus("absent");
  const excused = byStatus("excused");
  const cancelled = byStatus("cancelled");

  const baseAttended = Number(subject.baseAttended) || 0;
  const baseConducted = Number(subject.baseConducted) || 0;
  const requirement = Number(subject.requirement) || 0;

  const attended = baseAttended + present + excused;
  const conducted = baseConducted + present + absent;
  const soFarPercentage = conducted === 0 ? 0 : (attended / conducted) * 100;

  const hasSemester = Boolean(semesterStart && semesterEnd);
  const todayStr = toISODate(today);
  const markedTodayKeys = new Set(mine.filter((r) => r.date === todayStr).map((r) => r.startTime));
  const cancelledKeys = new Set(mine.filter((r) => r.status === "cancelled").map((r) => `${r.date}|${r.startTime}`));

  let totalLectures = 0;
  let remaining = 0;

  if (hasSemester) {
    const override = subject.totalAssignedLectures;
    const scheduled =
      override === null || override === undefined || override === ""
        ? countSemesterLectures({
            subjectId: subject.id,
            slots,
            startISO: semesterStart,
            endISO: semesterEnd,
            holidaySet,
          })
        : Number(override) || 0;

    // A cancelled class never counts towards the semester total.
    const cancelledInSemester = mine.filter(
      (r) => r.status === "cancelled" && r.date >= semesterStart && r.date <= semesterEnd,
    ).length;

    totalLectures = Math.max(0, scheduled - cancelledInSemester);
    remaining = countLecturesLeft({
      subjectId: subject.id,
      slots,
      startISO: semesterStart,
      endISO: semesterEnd,
      holidaySet,
      markedTodayKeys,
      cancelledKeys,
      today,
    });
  }

  const hasNumbers = hasSemester && totalLectures > 0;
  const percentage = hasNumbers ? (attended / totalLectures) * 100 : null;
  const requiredTotal = Math.ceil((requirement / 100) * totalLectures - 1e-9);
  const mustAttendMore = Math.max(0, requiredTotal - attended);
  const canStillMiss = remaining - mustAttendMore;
  const maxPossiblePercentage = hasNumbers
    ? Math.min(100, ((attended + remaining) / totalLectures) * 100)
    : null;

  let status = "unknown";
  if (hasNumbers) {
    if (attended >= requiredTotal) status = "secured";
    else if (maxPossiblePercentage < requirement) status = "danger";
    else if (canStillMiss >= 2) status = "safe";
    else status = "caution";
  }

  const note = !hasSemester
    ? "Set your semester dates in Routine"
    : totalLectures === 0
      ? "No classes in your routine yet"
      : "";

  return {
    attended,
    conducted,
    present,
    absent,
    excused,
    cancelled,
    requirement,
    soFarPercentage,
    percentage,
    hasSemester,
    totalLectures,
    remaining,
    requiredTotal,
    mustAttendMore,
    canStillMiss,
    maxPossiblePercentage,
    status,
    note,
  };
}

/** One-line advice for a class happening today. */
export function adviceFor(stats) {
  if (!stats) return null;

  const { status, canStillMiss, requirement, percentage, maxPossiblePercentage, note } = stats;

  if (status === "unknown") {
    return {
      tone: "caution",
      label: "SET DATES",
      reason: `${note || "Set your semester dates in Routine"} to see how many classes you can skip.`,
      now: null,
      maxPossible: null,
    };
  }

  const after = canStillMiss - 1;
  const base = { now: percentage.toFixed(1), maxPossible: maxPossiblePercentage.toFixed(1) };

  if (status === "secured") {
    return {
      tone: "safe",
      label: "SAFE TO MISS",
      reason: `You have secured ${requirement}%, so this class is optional.`,
      ...base,
    };
  }

  if (after < 0) {
    return {
      tone: "danger",
      label: "MUST ATTEND",
      reason: `You need this class to reach ${requirement}%.`,
      ...base,
    };
  }

  if (after >= 2) {
    return {
      tone: "safe",
      label: "SAFE TO MISS",
      reason: `You can still miss ${after} more ${after === 1 ? "class" : "classes"} after this one.`,
      ...base,
    };
  }

  return {
    tone: "caution",
    label: "RECOMMENDED",
    reason: after === 0 ? "This is your last safe skip in this subject." : "Only one safe skip left in this subject.",
    ...base,
  };
}

/**
 * Combined "so far" numbers across subjects. Kept for the overall ring only —
 * it never drives a status, badge or colour.
 */
export function overallStats(subjects, bySubject) {
  let attended = 0;
  let conducted = 0;
  let missed = 0;
  let below = 0;

  subjects.forEach((subject) => {
    const stats = bySubject[subject.id];
    if (!stats) return;
    attended += stats.attended;
    conducted += stats.conducted;
    missed += stats.absent;
    if (stats.status === "caution" || stats.status === "danger") below += 1;
  });

  return {
    attended,
    conducted,
    missed,
    below,
    percentage: conducted === 0 ? 0 : (attended / conducted) * 100,
  };
}

export { parseISODate, toISODate, addDays };