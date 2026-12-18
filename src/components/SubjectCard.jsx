import { MoreHorizontal } from "lucide-react";

const BAR = { safe: "bg-safe", secured: "bg-safe", caution: "bg-warn", danger: "bg-danger" };
const TEXT = { safe: "text-safe", secured: "text-safe", caution: "text-[#a8791d]", danger: "text-danger" };

const clamp = (value) => Math.max(0, Math.min(100, Number(value) || 0));

function statusLine(stats, requirement) {
  if (stats.status === "secured") return "Requirement secured. You can skip the rest of this subject.";
  if (stats.status === "danger") return `You can reach at most ${stats.maxPossiblePercentage.toFixed(1)}%.`;
  if (stats.status === "caution") {
    return stats.canStillMiss <= 0
      ? `No safe skips left — attend to stay above ${requirement}%.`
      : `Only one safe skip left — attend to stay above ${requirement}%.`;
  }
  return `You can still miss ${stats.canStillMiss} ${stats.canStillMiss === 1 ? "class" : "classes"}.`;
}

export default function SubjectCard({ subject, stats, onEdit, onDelete }) {
  const status = stats?.status || "safe";
  const requirement = stats?.requirement ?? 75;
  const hasNumbers = stats?.percentage !== null && stats?.percentage !== undefined;
  const percentage = hasNumbers ? clamp(stats.percentage) : 0;
  const baseAttended = Number(subject.baseAttended) || 0;
  const baseConducted = Number(subject.baseConducted) || 0;

  const headline = !stats ? "" : stats.note ? stats.note : statusLine(stats, requirement);
  const detail =
    !stats || stats.note
      ? null
      : `Attended ${stats.attended} of ${stats.totalLectures} · Must attend ${stats.mustAttendMore} more · Can still miss ${stats.canStillMiss} · Max possible ${stats.maxPossiblePercentage.toFixed(1)}%`;

  return (
    <article className="rounded-2xl bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-heading text-[15px] font-semibold text-foreground">{subject.name}</h3>
            {subject.active === false ? (
              <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                Inactive
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {subject.shortCode ? `${subject.shortCode} · ` : ""}Needs {requirement}%
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${subject.name}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors active:bg-muted"
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      <button type="button" onClick={onEdit} className="mt-3 block w-full text-left">
        <div className="flex items-end justify-between">
          <p className={"num text-[26px] font-semibold leading-none " + (TEXT[status] || TEXT.safe)}>
            {hasNumbers ? `${percentage.toFixed(1)}%` : "—"}
          </p>
          <p className="text-[11.5px] text-muted-foreground">
            {stats ? `${(stats.soFarPercentage ?? 0).toFixed(1)}% so far` : ""}
          </p>
        </div>

        <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={"h-full rounded-full transition-all duration-700 " + (BAR[status] || BAR.safe)}
            style={{ width: `${percentage}%` }}
          />
          <div
            className="absolute inset-y-0 w-0.5 bg-ink/50"
            style={{ left: `${clamp(requirement)}%` }}
            title={`Requirement ${requirement}%`}
          />
        </div>

        {baseConducted > 0 ? (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Includes {baseAttended}/{baseConducted} from before Unimate
          </p>
        ) : null}

        <div className="mt-2.5 space-y-1">
          <p className="text-[12px] font-medium text-foreground">{headline}</p>
          {detail ? <p className="text-[11px] leading-relaxed text-muted-foreground">{detail}</p> : null}
        </div>

        {stats?.note ? null : (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Semester: {stats?.totalLectures ?? 0} lectures · {stats?.remaining ?? 0} left
          </p>
        )}
      </button>
    </article>
  );
}