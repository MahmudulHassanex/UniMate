const BAR = { safe: "bg-safe", secured: "bg-safe", caution: "bg-warn", danger: "bg-danger" };
const TEXT = { safe: "text-safe", secured: "text-safe", caution: "text-[#a8791d]", danger: "text-danger" };

const clamp = (value) => Math.max(0, Math.min(100, Number(value) || 0));

export default function SubjectHealthRow({ name, shortCode, stats }) {
  const status = stats?.status || "safe";
  const hasNumbers = stats?.percentage !== null && stats?.percentage !== undefined;
  const pct = hasNumbers ? clamp(stats.percentage) : 0;
  const requirement = stats?.requirement ?? 75;
  const bar = BAR[status] || BAR.safe;

  const detail = stats?.note
    ? stats.note
    : `Attended ${stats?.attended ?? 0} of ${stats?.totalLectures ?? 0} · Must attend ${stats?.mustAttendMore ?? 0} more · Can still miss ${stats?.canStillMiss ?? 0} · Max possible ${(stats?.maxPossiblePercentage ?? 0).toFixed(1)}%`;

  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-[14px] font-medium text-foreground">{name}</p>
          {shortCode ? (
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground">
              {shortCode}
            </span>
          ) : null}
        </div>
        <p className={"num shrink-0 text-[15px] font-semibold " + (TEXT[status] || TEXT.safe)}>
          {hasNumbers ? `${pct.toFixed(1)}%` : "—"}
        </p>
      </div>

      <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={"h-full rounded-full transition-all duration-700 " + bar}
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute inset-y-0 w-0.5 bg-ink/50"
          style={{ left: `${clamp(requirement)}%` }}
          title={`Requirement ${requirement}%`}
        />
      </div>

      <div className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
        <span>{detail}</span>
      </div>
    </div>
  );
}