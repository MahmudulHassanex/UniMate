import { useMemo } from "react";
import { CalendarOff, Coffee } from "lucide-react";
import Sheet from "@/components/Sheet";
import { useMarkAttendance } from "@/hooks/useTrackerActions";
import { sortedSlotsForDay } from "@/lib/attendance";
import { formatDateLong, formatTime, parseISODate, toISODate } from "@/lib/dateUtils";

const OPTIONS = [
  { key: "present", label: "Present", active: "bg-safe text-white border-safe" },
  { key: "absent", label: "Absent", active: "bg-danger text-white border-danger" },
  { key: "cancelled", label: "Cancelled", active: "bg-ink text-white border-ink" },
];

export default function DaySheet({ open, onOpenChange, dateISO, subjects, slots, records, holiday }) {
  const mark = useMarkAttendance();
  const today = toISODate(new Date());
  const editable = !!dateISO && dateISO <= today && !holiday;

  const subjectById = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const dayRecords = useMemo(() => records.filter((r) => r.date === dateISO), [records, dateISO]);

  const daySlots = useMemo(() => {
    const date = parseISODate(dateISO);
    if (!date) return [];
    return sortedSlotsForDay(slots, date.getDay()).filter((slot) => subjectById[slot.subject]);
  }, [dateISO, slots, subjectById]);

  const orphanRecords = dayRecords.filter(
    (record) => !daySlots.some((slot) => slot.subject === record.subject && slot.startTime === record.startTime),
  );

  const recordFor = (subjectId, startTime) =>
    dayRecords.find((r) => r.subject === subjectId && r.startTime === startTime);

  const items = [
    ...daySlots.map((slot) => ({
      key: slot.id,
      subjectId: slot.subject,
      startTime: slot.startTime,
      endTime: slot.endTime,
      room: slot.room,
    })),
    ...orphanRecords.map((record) => ({
      key: record.id,
      subjectId: record.subject,
      startTime: record.startTime,
      endTime: record.endTime,
      room: "",
    })),
  ];

  const counts = dayRecords.reduce(
    (acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }),
    { present: 0, absent: 0, cancelled: 0 },
  );

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={formatDateLong(dateISO)}
      description={
        holiday
          ? undefined
          : editable
            ? "Tap a status to mark the class. Tap it again to clear it."
            : "You can mark classes once the day arrives."
      }
    >
      {holiday ? (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-soft/70 px-4 py-4">
          <Coffee size={18} className="text-brand" />
          <div>
            <p className="text-[13px] font-semibold text-brand-deep">Holiday · no classes</p>
            <p className="text-[11.5px] text-brand-deep/70">{holiday.name || "Holiday"}</p>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-8 text-center">
          <CalendarOff size={22} className="text-muted-foreground" />
          <p className="text-[13px] font-medium text-foreground">No classes on this day</p>
          <p className="text-[11.5px] text-muted-foreground">Nothing scheduled in your weekly routine.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {editable && (counts.present || counts.absent || counts.cancelled) ? (
            <p className="text-[11.5px] text-muted-foreground">
              {counts.present} present · {counts.absent} absent · {counts.cancelled} cancelled
            </p>
          ) : null}

          {items.map((item) => {
            const subject = subjectById[item.subjectId];
            const record = recordFor(item.subjectId, item.startTime);
            return (
              <div key={item.key} className="rounded-2xl border border-border/70 bg-background p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-foreground">{subject?.name || "Subject"}</p>
                    <p className="text-[11.5px] text-muted-foreground">
                      {formatTime(item.startTime)}
                      {item.endTime ? ` – ${formatTime(item.endTime)}` : ""}
                      {item.room ? ` · ${item.room}` : ""}
                    </p>
                  </div>
                  {!editable && record ? (
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {record.status}
                    </span>
                  ) : null}
                </div>

                {editable ? (
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {OPTIONS.map((option) => {
                      const isActive = record?.status === option.key;
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() =>
                            mark.mutate({
                              date: dateISO,
                              subject: item.subjectId,
                              startTime: item.startTime,
                              endTime: item.endTime,
                              status: isActive ? null : option.key,
                            })
                          }
                          className={
                            "min-h-[44px] rounded-xl border text-[12.5px] font-semibold transition-all active:scale-[0.97] " +
                            (isActive ? option.active : "border-border bg-card text-muted-foreground")
                          }
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}