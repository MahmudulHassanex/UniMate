import { useEffect, useRef, useState } from "react";
import { FileText, Loader2, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Sheet from "@/components/Sheet";
import { PrimaryButton } from "@/components/Buttons";
import { parseTimetable } from "@/lib/server-fns";
import { cleanSemesterDate, cleanSlots } from "@/lib/pdfImport";

const inputClass =
  "mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-[16px] text-foreground outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15";

export default function ImportTimetable({ open, onOpenChange, onParsed, profile }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dept, setDept] = useState("");
  const [section, setSection] = useState("");

  useEffect(() => {
    if (!open) return;
    setDept(profile?.department || "");
    setSection(profile?.section || "");
    setError("");
  }, [open, profile?.department, profile?.section]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.type && file.type !== "application/pdf") {
      setError("That isn't a PDF. Export your timetable as a PDF and try again.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("That PDF is larger than 5 MB. Try a smaller file, or add your routine manually.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
      const result = await parseTimetable({
        data: { fileUri: uploaded.file_uri, department: dept.trim(), section: section.trim() },
      });
      const slots = cleanSlots(result?.slots);
      if (!slots.length) {
        setError("We couldn't find any classes in that PDF. Try another file, or add your routine manually.");
        return;
      }
      onOpenChange(false);
      onParsed({
        slots,
        semesterStart: cleanSemesterDate(result?.semester_start),
        semesterEnd: cleanSemesterDate(result?.semester_end),
        department: dept.trim(),
        section: section.trim(),
      });
    } catch (e) {
      setError("We couldn't read that PDF. Please try another file, or add your routine manually.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Upload your timetable"
      description="A weekly timetable PDF — grid or list layout, scanned is fine too. Max 5 MB."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="import-dept" className="text-[10.5px] font-medium text-muted-foreground">
              Your department
            </label>
            <input
              id="import-dept"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              placeholder="e.g. CSE"
              disabled={busy}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="import-section" className="text-[10.5px] font-medium text-muted-foreground">
              Your section
            </label>
            <input
              id="import-section"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="e.g. A"
              disabled={busy}
              className={inputClass}
            />
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          One PDF usually lists every department and section. Tell us yours — only your classes reach your dashboard.
        </p>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-brand/40 bg-brand-soft/40 px-4 py-8 text-center">
          {busy ? (
            <>
              <Loader2 size={26} className="animate-spin text-brand" />
              <p className="mt-3 font-heading text-[15px] font-semibold text-foreground">Reading your PDF…</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                Finding your subjects, days and time slots. This takes a few seconds.
              </p>
            </>
          ) : (
            <>
              <FileText size={26} className="text-brand" />
              <p className="mt-3 font-heading text-[15px] font-semibold text-foreground">Choose your timetable PDF</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                We'll pull out every class and let you review it before anything is saved.
              </p>
            </>
          )}
        </div>

        <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleFile} />

        {error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger">{error}</p> : null}

        <div className="space-y-2">
          <PrimaryButton onClick={() => inputRef.current?.click()} disabled={busy}>
            <Upload size={17} />
            {busy ? "Reading…" : "Select PDF"}
          </PrimaryButton>
          <p className="text-center text-[11px] text-muted-foreground">
            Files are stored privately — only you can open them.
          </p>
        </div>
      </div>
    </Sheet>
  );
}