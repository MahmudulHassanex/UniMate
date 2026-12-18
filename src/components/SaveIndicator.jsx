import { Check, CloudUpload, Loader2 } from "lucide-react";

export default function SaveIndicator({ state = "idle" }) {
  if (state === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[10.5px] font-medium text-muted-foreground">
        <Loader2 size={11} className="animate-spin" />
        Saving
      </span>
    );
  }
  if (state === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[10.5px] font-semibold text-brand-deep">
        <Check size={11} strokeWidth={3} />
        Saved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[10.5px] font-medium text-muted-foreground">
      <CloudUpload size={11} />
      Synced
    </span>
  );
}