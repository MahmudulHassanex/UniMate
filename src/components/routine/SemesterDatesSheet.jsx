import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Sheet from "@/components/Sheet";
import { PrimaryButton } from "@/components/Buttons";
import { useInvalidateTracker } from "@/hooks/useTrackerActions";

const inputClass =
  "mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-[16px] text-foreground outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15";

export default function SemesterDatesSheet({ open, onOpenChange, profile }) {
  const invalidate = useInvalidateTracker();
  const [startISO, setStartISO] = useState("");
  const [endISO, setEndISO] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStartISO(profile?.semesterStart || "");
    setEndISO(profile?.semesterEnd || "");
    setError("");
  }, [open, profile]);

  async function handleSave() {
    if (!profile?.id) return;
    if (startISO && endISO && startISO > endISO) return setError("The start date must be before the end date.");
    setSaving(true);
    setError("");
    try {
      await base44.entities.Profile.update(profile.id, {
        semesterStart: startISO || null,
        semesterEnd: endISO || null,
      });
      await invalidate();
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "Could not save those dates. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Semester dates"
      description="Lecture counts are calculated between these two dates, skipping holidays."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="sem-start">
              Starts
            </label>
            <input id="sem-start" type="date" className={inputClass} value={startISO} onChange={(e) => setStartISO(e.target.value)} />
          </div>
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="sem-end">
              Ends
            </label>
            <input id="sem-end" type="date" className={inputClass} value={endISO} onChange={(e) => setEndISO(e.target.value)} />
          </div>
        </div>

        {error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger">{error}</p> : null}

        <PrimaryButton onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save dates"}
        </PrimaryButton>
      </div>
    </Sheet>
  );
}