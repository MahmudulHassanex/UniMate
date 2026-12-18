import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import MonthCalendar from "@/components/history/MonthCalendar";
import DaySheet from "@/components/history/DaySheet";
import SkeletonCard from "@/components/SkeletonCard";
import { useTracker } from "@/hooks/useTracker";
import { monthLabel, toISODate } from "@/lib/dateUtils";

export const Route = createFileRoute("/_authed/history")({ component: HistoryPage });

function HistoryPage() {
  const { subjects, slots, records, holidays, holidaySet, isLoading } = useTracker();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState(null);

  const holidayByDate = useMemo(() => Object.fromEntries(holidays.map((h) => [h.date, h])), [holidays]);

  const dayMap = useMemo(() => {
    const map = {};
    records.forEach((record) => {
      const entry = map[record.date] || { present: 0, absent: 0, cancelled: 0 };
      if (record.status === "present" || record.status === "excused") entry.present += 1;
      else if (record.status === "absent") entry.absent += 1;
      else if (record.status === "cancelled") entry.cancelled += 1;
      map[record.date] = entry;
    });
    return map;
  }, [records]);

  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const monthTotals = useMemo(() => {
    return Object.entries(dayMap)
      .filter(([date]) => date.startsWith(monthPrefix))
      .reduce(
        (acc, [, value]) => ({
          present: acc.present + value.present,
          absent: acc.absent + value.absent,
        }),
        { present: 0, absent: 0 },
      );
  }, [dayMap, monthPrefix]);

  const shift = (delta) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const header = <PageHeader eyebrow="Attendance log" title="History" />;

  if (isLoading) {
    return (
      <AppShell header={header}>
        <SkeletonCard rows={2} />
      </AppShell>
    );
  }

  return (
    <AppShell header={header}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Previous month"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition-colors active:bg-muted"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="text-center">
              <p className="font-heading text-[15px] font-semibold text-foreground">{monthLabel(cursor.year, cursor.month)}</p>
              <p className="text-[10.5px] text-muted-foreground">
                {monthTotals.present} present · {monthTotals.absent} absent
              </p>
            </div>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="Next month"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition-colors active:bg-muted"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <MonthCalendar
            year={cursor.year}
            month={cursor.month}
            selected={selected}
            dayMap={dayMap}
            holidaySet={holidaySet}
            onSelect={setSelected}
          />

          <div className="mt-3 flex items-center justify-center gap-4 border-t border-border/60 pt-3 text-[10.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-1.5 w-1.5 rounded-full bg-safe" /> Present
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-1.5 w-1.5 rounded-full bg-danger" /> Absent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-1.5 w-1.5 rounded-full bg-brand/40" /> Holiday
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSelected(toISODate(new Date()))}
          className="min-h-[48px] w-full rounded-xl border border-border bg-card text-[13.5px] font-medium text-foreground"
        >
          Mark today's classes
        </button>

        <p className="px-1 text-[11.5px] leading-relaxed text-muted-foreground">
          Tap any day to see its classes. Past days and today can be marked or corrected — holidays are left out of
          lecture counts.
        </p>
      </div>

      <DaySheet
        open={!!selected}
        onOpenChange={(value) => {
          if (!value) setSelected(null);
        }}
        dateISO={selected}
        subjects={subjects}
        slots={slots}
        records={records}
        holiday={selected ? holidayByDate[selected] : null}
      />
    </AppShell>
  );
}