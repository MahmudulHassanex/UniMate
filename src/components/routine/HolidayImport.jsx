import { useRef, useState } from "react";
import { CalendarDays, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import Sheet from "@/components/Sheet";
import { PrimaryButton, SecondaryButton } from "@/components/Buttons";
import { useInvalidateTracker } from "@/hooks/useTrackerActions";
import { parseAcademicCalendar } from "@/lib/server-fns";
import { cleanHolidays, cleanSemesterDate } from "@/lib/pdfImport";
import { formatDateShort } from "@/lib/dateUtils";

export default function HolidayImport({ open, onOpenChange, holidays, profile }) {
  const inputRef = useRef(null);
  const invalidate = useInvalidateTracker();
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [parsed, setParsed] = useState(null);

  const reset = () => {
    setParsed(null);
    setError("");
  };

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("That PDF is larger than 5 MB. Try a smaller file.");
      return;
    }

    setBusy(true);
    setError("");
    setParsed(null);
    try {
      const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
      const result = await parseAcademicCalendar({ data: { fileUri: uploaded.file_uri } });
      const cleaned = cleanHolidays(result?.holidays);
      if (!cleaned.length) {
        setError("We couldn't find any holiday dates in that PDF. Try another file.");
        return;
      }
      setParsed({
        holidays: cleaned,
        semesterStart: cleanSemesterDate(result?.semester_start),
        semesterEnd: cleanSemesterDate(result?.semester_end),
      });
    } catch (e) {
      setError("We couldn't read that PDF. Please try another file.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    if (!parsed) return;
    setSaving(true);
    try {
      const existing = new Set(holidays.map((h) => h.date));
      const fresh = parsed.holidays.filter((h) => !existing.has(h.date));
      if (fresh.length) await base44.entities.Holiday.bulkCreate(fresh);

      const start = parsed.semesterStart || profile?.semesterStart || null;
      const end = parsed.semesterEnd || profile?.semesterEnd || null;
      if (profile?.id && (parsed.semesterStart || parsed.semesterEnd)) {
        await base44.entities.Profile.update(profile.id, { semesterStart: start, semesterEnd: end });
      }

      await invalidate();
      toast.success(
        fresh.length
          ? `Added ${fresh.length} holiday${fresh.length === 1 ? "" : "s"}.`
          : "Those holidays are already in your calendar.",
        { description: `${existing.size + fresh.length} non-teaching days excluded from lecture counts.` },
      );
      reset();
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "Could not save those holidays. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) reset();
        onOpenChange(value);
      }}
      title="Import holidays"
      description="Upload your academic calendar PDF — we'll pull out every holiday and skip those days in lecture counts."
    >
      <div className="space-y-4">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background px-4 py-7 text-center">
          {busy ? (
            <>
              <Loader2 size={24} className="animate-spin text-brand" />
              <p className="mt-2.5 font-heading text-[14.5px] font-semibold text-foreground">Reading your PDF…</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">Expanding date ranges into single days.</p>
            </>
          ) : (
            <>
              <CalendarDays size={24} className="text-brand" />
              <p className="mt-2.5 font-heading text-[14.5px] font-semibold text-foreground">Academic calendar PDF</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">Holidays, festivals, vacation ranges.</p>
            </>
          )}
        </div>

        <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleFile} />

        {error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger">{error}</p> : null}

        {parsed ? (
          <div className="rounded-2xl border border-brand/30 bg-brand-soft/30 p-3.5">
            <p className="text-[12.5px] font-semibold text-brand-deep">
              {parsed.holidays.length} holiday{parsed.holidays.length === 1 ? "" : "s"} found
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-brand-deep/80">
              {parsed.holidays
                .slice(0, 5)
                .map((h) => `${h.name} (${formatDateShort(h.date)})`)
                .join(" · ")}
              {parsed.holidays.length > 5 ? ` · +${parsed.holidays.length - 5} more` : ""}
            </p>
            {parsed.semesterStart && parsed.semesterEnd ? (
              <p className="mt-1.5 text-[11px] text-brand-deep/70">
                Semester: {formatDateShort(parsed.semesterStart)} – {formatDateShort(parsed.semesterEnd)}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          {parsed ? (
            <PrimaryButton onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : `Save ${parsed.holidays.length} holidays`}
            </PrimaryButton>
          ) : (
            <SecondaryButton onClick={() => inputRef.current?.click()} disabled={busy}>
              <Upload size={17} />
              {busy ? "Reading…" : "Select PDF"}
            </SecondaryButton>
          )}
        </div>
      </div>
    </Sheet>
  );
}