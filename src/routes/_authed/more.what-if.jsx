import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { useTracker } from "@/hooks/useTracker";

export const Route = createFileRoute("/_authed/more/what-if")({ component: WhatIfPage });

function WhatIfPage() {
  const { subjects, stats } = useTracker();
  const active = subjects.filter((s) => s.active !== false);
  const [subjectId, setSubjectId] = useState(null);
  const [miss, setMiss] = useState(3);

  const selected = active.find((s) => s.id === subjectId) || active[0];
  const subjectStats = selected ? stats.bySubject[selected.id] : null;

  const result = useMemo(() => {
    if (!subjectStats) return null;
    const skipped = Math.min(miss, Math.max(0, subjectStats.remaining ?? 0));
    const hasNumbers = subjectStats.percentage !== null && subjectStats.percentage !== undefined;
    const simulated =
      !hasNumbers || subjectStats.totalLectures === 0
        ? null
        : ((subjectStats.attended + subjectStats.remaining - skipped) / subjectStats.totalLectures) * 100;
    return {
      current: subjectStats.percentage,
      skipped,
      simulated,
      requirement: subjectStats.requirement,
      note: subjectStats.note,
      staysAbove: simulated !== null && simulated >= subjectStats.requirement,
    };
  }, [subjectStats, miss]);

  return (
    <AppShell header={<PageHeader eyebrow="More" title="What-if Lab" />}>
      {!active.length ? (
        <EmptyState title="No subjects to simulate yet" description="Add a subject to try out scenarios." />
      ) : (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Subject</p>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {active.map((subject) => {
                const isActive = selected?.id === subject.id;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => setSubjectId(subject.id)}
                    className={
                      "min-h-[44px] shrink-0 rounded-xl border px-3.5 text-[12.5px] font-medium transition-colors " +
                      (isActive
                        ? "border-brand bg-brand text-white"
                        : "border-border bg-card text-muted-foreground")
                    }
                  >
                    {subject.shortCode || subject.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="text-[12px] font-medium text-foreground">Upcoming classes to miss</p>
            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMiss((n) => Math.max(0, n - 1))}
                aria-label="One fewer class"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-border text-foreground active:bg-muted"
              >
                <Minus size={18} />
              </button>
              <span className="num text-[34px] font-semibold leading-none text-foreground">{miss}</span>
              <button
                type="button"
                onClick={() =>
                  setMiss((n) => Math.min(subjectStats?.remaining > 0 ? subjectStats.remaining : 60, n + 1))
                }
                aria-label="One more class"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-border text-foreground active:bg-muted"
              >
                <Plus size={18} />
              </button>
            </div>
          </div>

          {result ? (
            <div className="rounded-2xl bg-ink p-5 text-white shadow-lift">
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-white/50">{selected.name}</p>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-[10.5px] text-white/50">Now</p>
                  <p className="num text-[20px] font-semibold">
                    {result.current === null ? "—" : `${result.current.toFixed(1)}%`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10.5px] text-white/50">After missing {result.skipped}</p>
                  <p className={"num text-[26px] font-semibold " + (result.staysAbove ? "text-mint" : "text-[#ffb3a8]")}>
                    {result.simulated === null ? "—" : `${result.simulated.toFixed(1)}%`}
                  </p>
                </div>
              </div>

              <div className="relative mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className={"h-full rounded-full transition-all duration-500 " + (result.staysAbove ? "bg-mint" : "bg-danger")}
                  style={{ width: `${Math.min(100, result.simulated ?? 0)}%` }}
                />
                <div
                  className="absolute top-0 h-full w-0.5 bg-white/60"
                  style={{ left: `${Math.min(100, result.requirement)}%` }}
                />
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-white/75">
                {result.simulated === null
                  ? result.note || "Set your semester dates in Routine to simulate this subject."
                  : result.staysAbove
                    ? `You'd pass — ${result.simulated.toFixed(1)}% is above your ${result.requirement}% requirement.`
                    : `You'd fail — ${result.simulated.toFixed(1)}% is below your ${result.requirement}% requirement.`}
              </p>
            </div>
          ) : null}

          <p className="px-1 text-[11.5px] leading-relaxed text-muted-foreground">
            This is a simulation only — nothing in your attendance is changed.
          </p>
        </div>
      )}
    </AppShell>
  );
}