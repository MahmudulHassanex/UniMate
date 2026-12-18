import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import SaveIndicator from "@/components/SaveIndicator";

export default function PageHeader({ eyebrow, title, right }) {
  const busy = useIsMutating() + useIsFetching() > 0;

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{eyebrow}</p>
        ) : null}
        <h1 className="mt-0.5 truncate font-heading text-[21px] font-semibold leading-tight text-foreground">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {right}
        <SaveIndicator state={busy ? "saving" : "saved"} />
      </div>
    </div>
  );
}