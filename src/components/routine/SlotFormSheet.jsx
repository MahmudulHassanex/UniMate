import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Sheet from "@/components/Sheet";
import { PrimaryButton, DangerButton } from "@/components/Buttons";
import { useInvalidateTracker } from "@/hooks/useTrackerActions";
import { WEEKDAYS } from "@/lib/dateUtils";

const inputClass =
  "mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-[16px] text-foreground outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15";

export default function SlotFormSheet({ open, onOpenChange, slot, subjects, defaultDay = 1, onDeleted }) {
  const invalidate = useInvalidateTracker();
  const [form, setForm] = useState({
    subject: "",
    dayOfWeek: defaultDay,
    startTime: "09:00",
    endTime: "10:00",
    room: "",
    professor: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      slot
        ? {
            subject: slot.subject,
            dayOfWeek: Number(slot.dayOfWeek),
            startTime: slot.startTime,
            endTime: slot.endTime,
            room: slot.room || "",
            professor: slot.professor || "",
          }
        : {
            subject: subjects[0]?.id || "",
            dayOfWeek: defaultDay,
            startTime: "09:00",
            endTime: "10:00",
            room: "",
            professor: "",
          },
    );
  }, [open, slot, defaultDay, subjects]);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  async function handleSave() {
    if (!form.subject) return setError("Choose a subject for this slot.");
    if (!form.startTime || !form.endTime) return setError("Add a start and end time.");
    if (form.startTime >= form.endTime) return setError("The end time must be after the start time.");

    setSaving(true);
    setError("");
    try {
      const payload = {
        subject: form.subject,
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        room: form.room.trim(),
        professor: form.professor.trim(),
      };
      if (slot) await base44.entities.RoutineSlot.update(slot.id, payload);
      else await base44.entities.RoutineSlot.create(payload);
      await invalidate();
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "Could not save this slot. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!slot) return;
    setSaving(true);
    try {
      await base44.entities.RoutineSlot.delete(slot.id);
      await invalidate();
      onOpenChange(false);
      onDeleted?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={slot ? "Edit class slot" : "Add a class slot"}
      description={slot ? undefined : "One weekly class in your timetable."}
    >
      {subjects.length === 0 ? (
        <p className="rounded-xl bg-muted px-3.5 py-3 text-[12.5px] text-muted-foreground">
          Add a subject first, then you can place it in your weekly routine.
        </p>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="slot-subject">
              Subject
            </label>
            <select
              id="slot-subject"
              className={inputClass}
              value={form.subject}
              onChange={(e) => update({ subject: e.target.value })}
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="slot-day">
              Day
            </label>
            <select
              id="slot-day"
              className={inputClass}
              value={form.dayOfWeek}
              onChange={(e) => update({ dayOfWeek: Number(e.target.value) })}
            >
              {WEEKDAYS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-muted-foreground" htmlFor="slot-start">
                Starts
              </label>
              <input
                id="slot-start"
                type="time"
                className={inputClass}
                value={form.startTime}
                onChange={(e) => update({ startTime: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[12px] font-medium text-muted-foreground" htmlFor="slot-end">
                Ends
              </label>
              <input
                id="slot-end"
                type="time"
                className={inputClass}
                value={form.endTime}
                onChange={(e) => update({ endTime: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-muted-foreground" htmlFor="slot-room">
                Room
              </label>
              <input
                id="slot-room"
                className={inputClass}
                value={form.room}
                onChange={(e) => update({ room: e.target.value })}
                placeholder="Room 204"
              />
            </div>
            <div>
              <label className="text-[12px] font-medium text-muted-foreground" htmlFor="slot-prof">
                Professor
              </label>
              <input
                id="slot-prof"
                className={inputClass}
                value={form.professor}
                onChange={(e) => update({ professor: e.target.value })}
                placeholder="Optional"
              />
            </div>
          </div>

          {error ? <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12.5px] font-medium text-danger">{error}</p> : null}

          <div className="space-y-2 pt-1">
            <PrimaryButton onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : slot ? "Save changes" : "Add slot"}
            </PrimaryButton>
            {slot ? (
              <DangerButton onClick={handleDelete} disabled={saving}>
                <Trash2 size={16} />
                Delete slot
              </DangerButton>
            ) : null}
          </div>
        </div>
      )}
    </Sheet>
  );
}