import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Clock3, FileUp, Plus, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import SkeletonCard from "@/components/SkeletonCard";
import EmptyState from "@/components/EmptyState";
import SlotFormSheet from "@/components/routine/SlotFormSheet";
import ImportTimetable from "@/components/routine/ImportTimetable";
import ImportReview from "@/components/routine/ImportReview";
import HolidayImport from "@/components/routine/HolidayImport";
import SemesterDatesSheet from "@/components/routine/SemesterDatesSheet";
import { useTracker } from "@/hooks/useTracker";
import { WEEKDAYS, formatDateRange, formatTime } from "@/lib/dateUtils";

export const Route = createFileRoute("/_authed/routine")({
  validateSearch: (search) => ({
    import: typeof search.import === "string" ? search.import : undefined,
  }),
  component: RoutinePage,
});

function RoutinePage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { profile, subjects, slots, holidays, isLoading } = useTracker();

  const [slotSheet, setSlotSheet] = useState({ open: false, slot: null, day: new Date().getDay() });
  const [importOpen, setImportOpen] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [holidayOpen, setHolidayOpen] = useState(false);
  const [semesterOpen, setSemesterOpen] = useState(false);

  useEffect(() => {
    if (search.import === "timetable") {
      setImportOpen(true);
      navigate({ to: "/routine", search: {}, replace: true });
    }
  }, [search.import, navigate]);

  const byDay = useMemo(() => {
    const map = Array.from({ length: 7 }, () => []);
    slots.forEach((slot) => {
      const day = Number(slot.dayOfWeek);
      if (day >= 0 && day <= 6) map[day].push(slot);
    });
    map.forEach((list) => list.sort((a, b) => a.startTime.localeCompare(b.startTime)));
    return map;
  }, [slots]);

  const subjectById = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const totalSlots = slots.length;

  const header = (
    <PageHeader
      eyebrow="Weekly timetable"
      title="Routine"
      right={
        <button
          type="button"
          onClick={() => setSlotSheet({ open: true, slot: null, day: new Date().getDay() })}
          disabled={!subjects.length}
          aria-label="Add class slot"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white shadow-[0_8px_20px_-12px_rgba(47,128,94,0.9)] transition-transform active:scale-95 disabled:opacity-40"
        >
          <Plus size={20} />
        </button>
      }
    />
  );

  if (isLoading) {
    return (
      <AppShell header={header}>
        <SkeletonCard rows={3} />
      </AppShell>
    );
  }

  return (
    <AppShell header={header}>
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="w-full rounded-2xl bg-ink p-4 text-left text-white shadow-lift transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-mint">
              <FileUp size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-[14.5px] font-semibold">Import timetable PDF</p>
              <p className="text-[11.5px] text-white/60">Builds your whole semester in one upload</p>
            </div>
            <ChevronRight size={18} className="text-white/40" />
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setHolidayOpen(true)}
            className="rounded-2xl bg-card p-3.5 text-left shadow-card transition-transform active:scale-[0.98]"
          >
            <CalendarDays size={17} className="text-brand" />
            <p className="mt-2 text-[12.5px] font-semibold text-foreground">Import holidays</p>
            <p className="mt-0.5 text-[10.5px] text-muted-foreground">
              {holidays.length ? `${holidays.length} saved` : "Academic calendar PDF"}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setSemesterOpen(true)}
            className="rounded-2xl bg-card p-3.5 text-left shadow-card transition-transform active:scale-[0.98]"
          >
            <Sparkles size={17} className="text-brand" />
            <p className="mt-2 text-[12.5px] font-semibold text-foreground">Semester dates</p>
            <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
              {profile?.semesterStart && profile?.semesterEnd
                ? formatDateRange(profile.semesterStart, profile.semesterEnd)
                : "Not set yet"}
            </p>
          </button>
        </div>

        {totalSlots === 0 ? (
          <EmptyState
            icon={Clock3}
            title="Your week is empty"
            description="Import your timetable PDF, or add class slots one at a time."
          >
            <button
              type="button"
              onClick={() => setSlotSheet({ open: true, slot: null, day: new Date().getDay() })}
              disabled={!subjects.length}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-[15px] font-semibold text-white disabled:opacity-40"
            >
              <Plus size={17} />
              Add a class slot
            </button>
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {byDay.map((list, day) => {
              if (!list.length) return null;
              return (
                <section key={day}>
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="font-heading text-[14px] font-semibold text-foreground">{WEEKDAYS[day]}</h2>
                    <button
                      type="button"
                      onClick={() => setSlotSheet({ open: true, slot: null, day })}
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-brand active:bg-brand-soft"
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                  <div className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-card shadow-card">
                    {list.map((slot) => {
                      const subject = subjectById[slot.subject];
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSlotSheet({ open: true, slot, day })}
                          className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted/60"
                        >
                          <span className="w-[68px] shrink-0">
                            <span className="num block text-[12.5px] font-semibold leading-tight text-foreground">
                              {formatTime(slot.startTime)}
                            </span>
                            <span className="block text-[10.5px] text-muted-foreground">{formatTime(slot.endTime)}</span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium text-foreground">
                              {subject?.name || "Subject"}
                            </span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {[slot.room, slot.professor].filter(Boolean).join(" · ") || "No room set"}
                            </span>
                          </span>
                          <ChevronRight size={16} className="shrink-0 text-muted-foreground/50" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            <p className="pb-2 text-center text-[11px] text-muted-foreground">
              {totalSlots} weekly classes · tap a class to edit it
            </p>
          </div>
        )}
      </div>

      <SlotFormSheet
        open={slotSheet.open}
        onOpenChange={(value) => setSlotSheet((prev) => ({ ...prev, open: value }))}
        slot={slotSheet.slot}
        subjects={subjects}
        defaultDay={slotSheet.day}
      />
      <ImportTimetable
        open={importOpen}
        onOpenChange={setImportOpen}
        onParsed={(result) => setParsed(result)}
        profile={profile}
      />
      <ImportReview
        open={!!parsed}
        onOpenChange={(value) => {
          if (!value) setParsed(null);
        }}
        parsed={parsed}
        subjects={subjects}
        holidays={holidays}
        profile={profile}
      />
      <HolidayImport
        open={holidayOpen}
        onOpenChange={setHolidayOpen}
        holidays={holidays}
        profile={profile}
      />
      <SemesterDatesSheet open={semesterOpen} onOpenChange={setSemesterOpen} profile={profile} />
    </AppShell>
  );
}