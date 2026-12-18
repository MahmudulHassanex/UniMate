import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import Sheet from "@/components/Sheet";
import { PrimaryButton } from "@/components/Buttons";
import { useInvalidateTracker } from "@/hooks/useTrackerActions";
import { buildHolidaySet, countSemesterLectures } from "@/lib/attendance";
import { filterSlotsByGroup, groupSlots } from "@/lib/pdfImport";

const inputClass =
  "mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-[16px] text-foreground outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15";

export default function ImportReview({ open, onOpenChange, parsed, subjects, holidays, profile }) {
  const invalidate = useInvalidateTracker();
  const [groups, setGroups] = useState([]);
  const [startISO, setStartISO] = useState("");
  const [endISO, setEndISO] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dept, setDept] = useState("");
  const [sec, setSec] = useState("");
  const lastParsed = useRef(null);

  useEffect(() => {
    if (!open || !parsed) return;
    setDept(parsed.department || profile?.department || "");
    setSec(parsed.section || profile?.section || "");
    setStartISO(parsed.semesterStart || profile?.semesterStart || "");
    setEndISO(parsed.semesterEnd || profile?.semesterEnd || "");
    setError("");
  }, [open, parsed, profile]);

  useEffect(() => {
    if (!open || !parsed) return;
    const isNewParse = lastParsed.current !== parsed;
    lastParsed.current = parsed;
    const visible = filterSlotsByGroup(parsed.slots, dept, sec);

    setGroups((prev) => {
      const previous = isNewParse ? new Map() : new Map(prev.map((group) => [group.id, group]));
      return groupSlots(visible).map((group) => {
        const existing = subjects.find((s) => s.name.trim().toLowerCase() === group.name.trim().toLowerCase());
        const old = previous.get(group.id);
        return {
          ...group,
          name: old ? old.name : group.name,
          code: old ? old.code : group.code,
          include: old ? old.include : true,
          attended: old ? old.attended : existing ? String(existing.baseAttended ?? 0) : "",
          conducted: old ? old.conducted : existing ? String(existing.baseConducted ?? 0) : "",
          existing: existing || null,
        };
      });
    });
  }, [open, parsed, dept, sec, subjects]);

  const totalSlots = parsed?.slots?.length || 0;
  const visibleSlots = useMemo(() => filterSlotsByGroup(parsed?.slots, dept, sec), [parsed, dept, sec]);

  const flatSlots = useMemo(
    () => groups.flatMap((group) => group.slots.map((slot) => ({ ...slot, subject: group.id }))),
    [groups],
  );
  const holidaySet = useMemo(() => buildHolidaySet(holidays), [holidays]);

  const totalFor = (groupId) =>
    countSemesterLectures({ subjectId: groupId, slots: flatSlots, startISO, endISO, holidaySet });

  const updateGroup = (id, patch) =>
    setGroups((prev) => prev.map((group) => (group.id === id ? { ...group, ...patch } : group)));

  const chosen = groups.filter((group) => group.include);
  const totalClasses = chosen.reduce((sum, group) => sum + group.slots.length, 0);

  async function handleSave() {
    if (!chosen.length) return setError("Select at least one subject to import.");
    if (startISO && endISO && startISO > endISO) return setError("The semester start must be before the end date.");
    for (const group of chosen) {
      const attended = Math.max(0, Number(group.attended) || 0);
      const conducted = Math.max(0, Number(group.conducted) || 0);
      if (attended > conducted) return setError(`"${group.name}": attended can't be more than conducted.`);
    }

    setSaving(true);
    setError("");
    try {
      const idMap = {};
      let newSubjects = 0;

      for (const group of chosen) {
        const attended = Math.max(0, Number(group.attended) || 0);
        const conducted = Math.max(0, Number(group.conducted) || 0);

        if (group.existing) {
          const patch = { baseAttended: attended, baseConducted: conducted };
          if (group.code && !group.existing.shortCode) patch.shortCode = group.code;
          await base44.entities.Subject.update(group.existing.id, patch);
          idMap[group.id] = group.existing.id;
        } else {
          const created = await base44.entities.Subject.create({
            name: group.name.trim(),
            shortCode: group.code.trim(),
            requirement: Number(profile?.defaultRequirement) || 75,
            active: true,
            baseAttended: attended,
            baseConducted: conducted,
          });
          idMap[group.id] = created.id;
          newSubjects += 1;
        }
      }

      await base44.entities.RoutineSlot.deleteMany({});
      const payload = flatSlots
        .filter((slot) => idMap[slot.subject])
        .map((slot) => ({
          subject: idMap[slot.subject],
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          room: slot.room,
          professor: slot.professor,
        }));

      if (payload.length) await base44.entities.RoutineSlot.bulkCreate(payload);

      if (profile?.id) {
        await base44.entities.Profile.update(profile.id, {
          semesterStart: startISO || null,
          semesterEnd: endISO || null,
          department: dept.trim(),
          section: sec.trim(),
        });
      }

      await invalidate();

      const first = chosen[0];
      toast.success(
        `Imported ${payload.length} weekly classes (${newSubjects} new subject${newSubjects === 1 ? "" : "s"}).`,
        {
          description: `${first.name}: ${totalFor(first.id)} lectures this semester.`,
        },
      );
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "Something went wrong while saving. Nothing was changed — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Review your timetable"
      description="Check each subject before it's added. Nothing is saved until you tap Add to my subjects."
    >
      <div className="space-y-3">
        <div className="rounded-2xl border border-border bg-background p-3.5">
          <p className="text-[12px] font-medium text-foreground">Your classes</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            Shared timetables list every department. Only the classes that match your group are added.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="review-dept" className="text-[10.5px] font-medium text-muted-foreground">
                Department
              </label>
              <input
                id="review-dept"
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                placeholder="e.g. CSE"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="review-section" className="text-[10.5px] font-medium text-muted-foreground">
                Section
              </label>
              <input
                id="review-section"
                value={sec}
                onChange={(e) => setSec(e.target.value)}
                placeholder="e.g. A"
                className={inputClass}
              />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-brand-deep">
              {dept || sec
                ? `${visibleSlots.length} of ${totalSlots} classes are yours`
                : `${totalSlots} classes in this PDF`}
            </p>
            {dept || sec ? (
              <button
                type="button"
                onClick={() => {
                  setDept("");
                  setSec("");
                }}
                className="text-[11px] font-semibold text-brand"
              >
                Show all
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-brand-soft/60 px-3.5 py-2.5">
          <Sparkles size={15} className="text-brand" />
          <p className="text-[11.5px] font-medium text-brand-deep">
            {chosen.length} subjects · {totalClasses} weekly classes found
          </p>
        </div>

        {!groups.length && totalSlots ? (
          <p className="rounded-xl bg-warn/15 px-3 py-2.5 text-[12.5px] font-medium text-foreground">
            No class matches “{[dept, sec].filter(Boolean).join(" · ")}”. Check the spelling, or tap Show all.
          </p>
        ) : null}

        {groups.map((group) => (
          <div
            key={group.id}
            className={
              "rounded-2xl border p-3.5 transition-colors " +
              (group.include ? "border-brand/30 bg-brand-soft/25" : "border-border bg-background")
            }
          >
            <div className="flex items-start gap-2.5">
              <button
                type="button"
                onClick={() => updateGroup(group.id, { include: !group.include })}
                aria-label={group.include ? `Exclude ${group.name}` : `Include ${group.name}`}
                className={
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors " +
                  (group.include ? "border-brand bg-brand text-white" : "border-border bg-card")
                }
              >
                {group.include ? <Check size={14} strokeWidth={3} /> : null}
              </button>

              <div className="min-w-0 flex-1">
                <input
                  value={group.name}
                  onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                  disabled={!!group.existing}
                  className="w-full truncate rounded-lg border border-transparent bg-transparent px-0 py-0 font-heading text-[14.5px] font-semibold text-foreground outline-none focus:border-border focus:px-2 focus:py-1 disabled:opacity-100"
                />
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    value={group.code}
                    onChange={(e) => updateGroup(group.id, { code: e.target.value })}
                    placeholder="Code"
                    className="h-9 w-24 rounded-lg border border-border bg-card px-2 text-[16px] text-foreground outline-none focus:border-brand"
                  />
                  {group.existing ? (
                    <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      already in your list
                    </span>
                  ) : (
                    <span className="rounded-md bg-brand/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-brand">
                      new subject
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                  {group.slots.length} classes/week · {totalFor(group.id)} lectures this semester
                </p>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10.5px] font-medium text-muted-foreground">Attended so far</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={group.attended}
                      onChange={(e) => updateGroup(group.id, { attended: e.target.value })}
                      placeholder="0"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] font-medium text-muted-foreground">Conducted so far</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={group.conducted}
                      onChange={(e) => updateGroup(group.id, { conducted: e.target.value })}
                      placeholder="0"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        <div className="rounded-2xl border border-border bg-background p-3.5">
          <p className="text-[12px] font-medium text-foreground">Semester dates</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Used to count lectures this semester. Prefilled if your PDF stated them.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10.5px] font-medium text-muted-foreground">Starts</label>
              <input
                type="date"
                value={startISO || ""}
                onChange={(e) => setStartISO(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-[10.5px] font-medium text-muted-foreground">Ends</label>
              <input type="date" value={endISO || ""} onChange={(e) => setEndISO(e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>

        {error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger">{error}</p> : null}

        <div className="pt-1">
          <PrimaryButton onClick={handleSave} disabled={saving || !chosen.length}>
            {saving ? "Saving…" : "Add to my subjects"}
          </PrimaryButton>
        </div>
      </div>
    </Sheet>
  );
}