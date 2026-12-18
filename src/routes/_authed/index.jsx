import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BookOpen, CalendarPlus, Coffee, Upload } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import TodayClassCard from "@/components/TodayClassCard";
import SubjectHealthRow from "@/components/SubjectHealthRow";
import SubjectFormSheet from "@/components/SubjectFormSheet";
import SkeletonCard from "@/components/SkeletonCard";
import EmptyState from "@/components/EmptyState";
import { PrimaryButton, SecondaryButton } from "@/components/Buttons";
import { useTracker } from "@/hooks/useTracker";
import { useMarkAttendance } from "@/hooks/useTrackerActions";
import { adviceFor, sortedSlotsForDay } from "@/lib/attendance";
import { formatTime, greetingFor, toISODate } from "@/lib/dateUtils";

export const Route = createFileRoute("/_authed/")({ component: HomePage });

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { profile, subjects, slots, records, holidays, stats, isLoading } = useTracker();
  const mark = useMarkAttendance();
  const [addOpen, setAddOpen] = useState(false);

  const now = new Date();
  const todayStr = toISODate(now);
  const requirement = Number(profile?.defaultRequirement) || 75;
  const firstName = ((profile?.name || user?.full_name || "").trim().split(" ")[0] || "").trim();

  const subjectById = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const todayRecords = useMemo(() => {
    const map = {};
    records
      .filter((r) => r.date === todayStr)
      .forEach((r) => {
        map[`${r.subject}|${r.startTime}`] = r;
      });
    return map;
  }, [records, todayStr]);

  const holidayToday = holidays.find((h) => h.date === todayStr);
  const activeSubjects = subjects.filter((s) => s.active !== false);
  const todaysSlots = sortedSlotsForDay(slots, now.getDay()).filter((slot) => subjectById[slot.subject]);

  const header = (
    <PageHeader
      eyebrow={now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
      title={`${greetingFor(now.getHours())}${firstName ? `, ${firstName}` : ""}`}
    />
  );

  if (isLoading) {
    return (
      <AppShell header={header}>
        <SkeletonCard rows={2} />
      </AppShell>
    );
  }

  if (subjects.length === 0) {
    return (
      <AppShell header={header}>
        <div className="space-y-4 fade-rise">
          <div className="rounded-3xl bg-ink px-5 py-6 text-white shadow-lift">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-white/50">Welcome to Unimate</p>
            <h2 className="mt-1.5 font-heading text-[23px] font-semibold leading-tight">Your campus, in sync.</h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/65">
              Track every class, know exactly how many you can safely skip, and see where you stand in seconds.
            </p>
          </div>

          <div className="rounded-3xl bg-card p-5 shadow-card">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <CalendarPlus size={24} strokeWidth={1.8} />
            </div>
            <h2 className="mt-4 font-heading text-[19px] font-semibold text-foreground">Let's set up your semester</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
              Upload your timetable PDF and Unimate builds your subjects, weekly routine and lecture counts in seconds.
            </p>
            <div className="mt-5 space-y-2.5">
              <PrimaryButton onClick={() => navigate({ to: "/routine", search: { import: "timetable" } })}>
                <Upload size={17} />
                Upload timetable PDF
              </PrimaryButton>
              <SecondaryButton onClick={() => setAddOpen(true)}>Add a subject manually</SecondaryButton>
            </div>
          </div>
        </div>

        <SubjectFormSheet open={addOpen} onOpenChange={setAddOpen} defaultRequirement={requirement} />
      </AppShell>
    );
  }

  return (
    <AppShell header={header}>
      <div className="space-y-6">
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="font-heading text-[15px] font-semibold text-foreground">Today's classes</h2>
            <span className="text-[11px] text-muted-foreground">
              {holidayToday ? "Holiday" : `${todaysSlots.length} scheduled`}
            </span>
          </div>

          {holidayToday ? (
            <div className="flex items-center gap-3 rounded-2xl bg-brand-soft/70 px-4 py-4">
              <Coffee size={18} className="text-brand" />
              <div>
                <p className="text-[13px] font-semibold text-brand-deep">Holiday · no classes</p>
                <p className="text-[11.5px] text-brand-deep/70">{holidayToday.name}</p>
              </div>
            </div>
          ) : todaysSlots.length === 0 ? (
            <EmptyState
              icon={Coffee}
              title="No classes scheduled today"
              description="Enjoy the free day — or add a slot to your weekly routine."
            />
          ) : (
            <div className="space-y-2.5">
              {todaysSlots.map((slot) => {
                const subject = subjectById[slot.subject];
                const record = todayRecords[`${slot.subject}|${slot.startTime}`];
                const subjectStats = stats.bySubject[slot.subject];
                return (
                  <TodayClassCard
                    key={slot.id}
                    slot={{
                      subjectName: subject?.name || "Subject",
                      startTime: slot.startTime,
                      endTime: slot.endTime,
                      room: slot.room,
                    }}
                    status={record?.status || null}
                    onSetStatus={(status) =>
                      mark.mutate({
                        date: todayStr,
                        subject: slot.subject,
                        startTime: slot.startTime,
                        endTime: slot.endTime,
                        status,
                      })
                    }
                    advice={subjectStats ? adviceFor(subjectStats) : null}
                  />
                );
              })}
            </div>
          )}
        </section>

        {activeSubjects.length > 0 ? (
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-heading text-[15px] font-semibold text-foreground">Subject health</h2>
              <button
                type="button"
                onClick={() => navigate({ to: "/subjects" })}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand"
              >
                <BookOpen size={12} /> {activeSubjects.length} subjects
              </button>
            </div>
            <div className="divide-y divide-border/60 rounded-2xl bg-card px-4 shadow-card">
              {activeSubjects.map((subject) => {
                const subjectStats = stats.bySubject[subject.id];
                return (
                  <SubjectHealthRow
                    key={subject.id}
                    name={subject.name}
                    shortCode={subject.shortCode}
                    stats={subjectStats}
                  />
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}