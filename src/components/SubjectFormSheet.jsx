import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Sheet from "@/components/Sheet";
import { PrimaryButton, DangerButton } from "@/components/Buttons";
import { useInvalidateTracker } from "@/hooks/useTrackerActions";

const inputClass =
  "mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-[16px] text-foreground outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15";

const emptyForm = {
  name: "",
  shortCode: "",
  requirement: 75,
  active: true,
  baseAttended: 0,
  baseConducted: 0,
  totalAssignedLectures: "",
};

export default function SubjectFormSheet({ open, onOpenChange, subject, defaultRequirement = 75 }) {
  const invalidate = useInvalidateTracker();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      subject
        ? {
            name: subject.name || "",
            shortCode: subject.shortCode || "",
            requirement: subject.requirement ?? 75,
            active: subject.active !== false,
            baseAttended: subject.baseAttended ?? 0,
            baseConducted: subject.baseConducted ?? 0,
            totalAssignedLectures:
              subject.totalAssignedLectures === null || subject.totalAssignedLectures === undefined
                ? ""
                : subject.totalAssignedLectures,
          }
        : { ...emptyForm, requirement: defaultRequirement ?? 75 },
    );
  }, [open, subject, defaultRequirement]);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  async function handleSave() {
    const name = form.name.trim();
    const attended = Math.max(0, Number(form.baseAttended) || 0);
    const conducted = Math.max(0, Number(form.baseConducted) || 0);
    const requirement = Math.min(100, Math.max(1, Number(form.requirement) || 75));

    if (!name) return setError("Give this subject a name.");
    if (attended > conducted) return setError("Attended so far can't be more than conducted so far.");

    const payload = {
      name,
      shortCode: form.shortCode.trim(),
      requirement,
      active: !!form.active,
      baseAttended: attended,
      baseConducted: conducted,
      totalAssignedLectures:
        form.totalAssignedLectures === "" || form.totalAssignedLectures === null
          ? null
          : Math.max(0, Number(form.totalAssignedLectures) || 0),
    };

    setSaving(true);
    setError("");
    try {
      if (subject) await base44.entities.Subject.update(subject.id, payload);
      else await base44.entities.Subject.create(payload);
      await invalidate();
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "Could not save this subject. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={subject ? "Edit subject" : "Add a subject"}
      description={subject ? undefined : "Track attendance for one subject this semester."}
    >
      <div className="space-y-4">
        <div>
          <label className="text-[12px] font-medium text-muted-foreground" htmlFor="subject-name">
            Subject name
          </label>
          <input
            id="subject-name"
            className={inputClass}
            value={form.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="Engineering Mathematics I"
            autoComplete="off"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="subject-code">
              Short code
            </label>
            <input
              id="subject-code"
              className={inputClass}
              value={form.shortCode}
              onChange={(e) => update({ shortCode: e.target.value })}
              placeholder="MA101"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="subject-req">
              Required %
            </label>
            <input
              id="subject-req"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              className={inputClass}
              value={form.requirement}
              onChange={(e) => update({ requirement: e.target.value })}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => update({ active: !form.active })}
          className="flex w-full items-center justify-between rounded-xl border border-border bg-background px-3.5 py-3 text-left"
        >
          <span>
            <span className="block text-[14px] font-medium text-foreground">Currently studying</span>
            <span className="block text-[11.5px] text-muted-foreground">Turn off for subjects you've finished</span>
          </span>
          <span
            className={
              "relative h-6 w-11 shrink-0 rounded-full transition-colors " + (form.active ? "bg-brand" : "bg-muted")
            }
          >
            <span
              className={
                "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " +
                (form.active ? "left-[22px]" : "left-0.5")
              }
            />
          </span>
        </button>

        <div className="rounded-xl bg-muted/60 p-3.5">
          <p className="text-[12px] font-medium text-foreground">Attended so far</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Joined mid-semester? Add the classes you already attended and the total classes held before you started
            using Unimate. Everything you mark here is added on top.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-muted-foreground" htmlFor="base-attended">
                Attended so far
              </label>
              <input
                id="base-attended"
                type="number"
                inputMode="numeric"
                min={0}
                className={inputClass}
                value={form.baseAttended}
                onChange={(e) => update({ baseAttended: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground" htmlFor="base-conducted">
                Conducted so far
              </label>
              <input
                id="base-conducted"
                type="number"
                inputMode="numeric"
                min={0}
                className={inputClass}
                value={form.baseConducted}
                onChange={(e) => update({ baseConducted: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div>
          <label className="text-[12px] font-medium text-muted-foreground" htmlFor="subject-total">
            Total lectures this semester <span className="font-normal">(optional)</span>
          </label>
          <input
            id="subject-total"
            type="number"
            inputMode="numeric"
            min={0}
            className={inputClass}
            value={form.totalAssignedLectures}
            onChange={(e) => update({ totalAssignedLectures: e.target.value })}
            placeholder="Counted from your routine"
          />
          <p className="mt-1 text-[10.5px] text-muted-foreground">
            Override the lecture count Unimate calculates from your weekly routine.
          </p>
        </div>

        {error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger">{error}</p> : null}

        <div className="space-y-2 pt-1">
          <PrimaryButton onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : subject ? "Save changes" : "Add subject"}
          </PrimaryButton>
        </div>
      </div>
    </Sheet>
  );
}

export function DeleteSubjectDialog({ subject, open, onOpenChange, onDeleted }) {
  const invalidate = useInvalidateTracker();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!subject) return;
    setBusy(true);
    try {
      await base44.entities.RoutineSlot.deleteMany({ subject: subject.id });
      await base44.entities.AttendanceRecord.deleteMany({ subject: subject.id });
      await base44.entities.Subject.delete(subject.id);
      await invalidate();
      onOpenChange(false);
      onDeleted?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${subject?.name || "subject"}?`}
      description="This also removes its weekly routine slots and every attendance record you marked for it. This can't be undone."
    >
      <div className="space-y-2">
        <DangerButton onClick={handleDelete} disabled={busy}>
          <Trash2 size={16} />
          {busy ? "Deleting…" : "Delete subject"}
        </DangerButton>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="min-h-[48px] w-full rounded-xl text-[14px] font-medium text-muted-foreground"
        >
          Keep it
        </button>
      </div>
    </Sheet>
  );
}