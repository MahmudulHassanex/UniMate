const TONES = {
  safe: { dot: "bg-safe", pill: "bg-brand-soft text-brand-deep", label: "SAFE TO MISS" },
  caution: { dot: "bg-warn", pill: "bg-warn/25 text-[#8a6415]", label: "RECOMMENDED" },
  danger: { dot: "bg-danger", pill: "bg-danger/15 text-danger", label: "MUST ATTEND" },
  recovery: { dot: "bg-danger", pill: "bg-danger/15 text-danger", label: "RECOVERY NEEDED" },
};

function fmt(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function TodayClassCard({ slot, status, onSetStatus, advice }) {
  const tone = TONES[advice?.tone] || TONES.safe;

  const options = [
    { key: "present", label: "Present", active: "bg-safe text-white border-safe" },
    { key: "absent", label: "Absent", active: "bg-danger text-white border-danger" },
    { key: "cancelled", label: "Cancelled", active: "bg-ink text-white border-ink" },
  ];

  return (
    <article className="rounded-2xl bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-heading text-[15px] font-semibold leading-tight text-foreground">
            {slot.subjectName}
          </p>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            {fmt(slot.startTime)} – {fmt(slot.endTime)}
            {slot.room ? ` · ${slot.room}` : ""}
          </p>
        </div>
        <span className={"shrink-0 rounded-full px-2.5 py-1 text-[9.5px] font-bold tracking-[0.08em] " + tone.pill}>
          {advice?.label || tone.label}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {options.map((opt) => {
          const isActive = status === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSetStatus(isActive ? null : opt.key)}
              className={
                "min-h-[44px] rounded-xl border text-[13px] font-semibold transition-all duration-150 active:scale-[0.97] " +
                (isActive ? opt.active : "border-border bg-background text-muted-foreground")
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {advice ? (
        <div className="mt-3 flex items-start gap-2 border-t border-border/60 pt-2.5">
          <span className={"mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full " + tone.dot} />
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            {advice.reason}
            {advice.now ? (
              <span className="ml-1 font-medium text-foreground/80">
                {advice.now}% now · {advice.maxPossible}% max
              </span>
            ) : null}
          </p>
        </div>
      ) : null}
    </article>
  );
}