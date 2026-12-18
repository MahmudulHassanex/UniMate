import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, LogOut, Moon, ShieldCheck, Trash2, Upload, UserX } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import Sheet from "@/components/Sheet";
import { PrimaryButton, SecondaryButton, DangerButton } from "@/components/Buttons";
import { useAuth } from "@/lib/AuthContext";
import { useTracker } from "@/hooks/useTracker";
import { useInvalidateTracker, useSaveProfile } from "@/hooks/useTrackerActions";
import { buildBackup, validateBackup } from "@/lib/backup";
import { todayISO } from "@/lib/dateUtils";

export const Route = createFileRoute("/_authed/more/settings")({ component: SettingsPage });

const inputClass =
  "mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-[16px] text-foreground outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15";

function SettingsPage() {
  const { user, logout } = useAuth();
  const { profile, subjects, slots, records, holidays } = useTracker();
  const saveProfile = useSaveProfile();
  const invalidate = useInvalidateTracker();
  const importRef = useRef(null);

  const [name, setName] = useState("");
  const [requirement, setRequirement] = useState(75);
  const [confirm, setConfirm] = useState(null);
  const [importError, setImportError] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || "");
    setRequirement(profile.defaultRequirement ?? 75);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const commitName = () => {
    if (!profile?.id) return;
    const next = name.trim();
    if (next === (profile.name || "")) return;
    saveProfile.mutate({ id: profile.id, patch: { name: next } });
  };

  const commitRequirement = () => {
    if (!profile?.id) return;
    const next = Math.min(100, Math.max(1, Number(requirement) || 75));
    setRequirement(next);
    if (next === (profile.defaultRequirement ?? 75)) return;
    saveProfile.mutate({ id: profile.id, patch: { defaultRequirement: next } });
  };

  const toggleDark = () => {
    if (!profile?.id) return;
    saveProfile.mutate({ id: profile.id, patch: { darkMode: !profile.darkMode } });
  };

  function handleExport() {
    const backup = buildBackup({ profile, subjects, slots, records, holidays });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `unimate-${todayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded.");
  }

  async function handleImportFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportError("");

    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch (e) {
      setImportError("That file isn't valid JSON. Nothing was changed.");
      return;
    }

    const validation = validateBackup(parsed);
    if (!validation.ok) {
      setImportError(`${validation.error} Nothing was changed.`);
      return;
    }

    setBusy("import");
    try {
      const data = validation.data;

      await base44.entities.AttendanceRecord.deleteMany({});
      await base44.entities.RoutineSlot.deleteMany({});
      await base44.entities.Subject.deleteMany({});
      await base44.entities.Holiday.deleteMany({});

      const idMap = {};
      for (const subject of data.subjects) {
        const created = await base44.entities.Subject.create({
          name: subject.name,
          shortCode: subject.shortCode,
          requirement: subject.requirement,
          active: subject.active,
          baseAttended: subject.baseAttended,
          baseConducted: subject.baseConducted,
          totalAssignedLectures: subject.totalAssignedLectures,
        });
        idMap[subject.oldId] = created.id;
      }

      const slotPayload = data.slots.map((slot) => ({ ...slot, subject: idMap[slot.subject] })).filter((s) => s.subject);
      if (slotPayload.length) await base44.entities.RoutineSlot.bulkCreate(slotPayload);

      const recordPayload = data.records
        .map((record) => ({ ...record, subject: idMap[record.subject] }))
        .filter((r) => r.subject);
      if (recordPayload.length) await base44.entities.AttendanceRecord.bulkCreate(recordPayload);

      if (data.holidays.length) await base44.entities.Holiday.bulkCreate(data.holidays);

      if (data.profile && profile?.id) {
        await base44.entities.Profile.update(profile.id, data.profile);
        setName(data.profile.name || "");
        setRequirement(data.profile.defaultRequirement ?? 75);
      }

      await invalidate();
      toast.success(`Restored ${data.subjects.length} subjects and ${recordPayload.length} records.`);
    } catch (e) {
      setImportError("The restore stopped partway. Check your data before trying again.");
    } finally {
      setBusy("");
    }
  }

  async function clearAllData() {
    await base44.entities.AttendanceRecord.deleteMany({});
    await base44.entities.RoutineSlot.deleteMany({});
    await base44.entities.Subject.deleteMany({});
    await base44.entities.Holiday.deleteMany({});
    if (profile?.id) {
      await base44.entities.Profile.update(profile.id, {
        name: "",
        defaultRequirement: 75,
        semesterStart: null,
        semesterEnd: null,
      });
    }
    await invalidate();
  }

  async function handleClear() {
    setBusy("clear");
    try {
      await clearAllData();
      setName("");
      setRequirement(75);
      toast.success("All your data has been cleared.");
      setConfirm(null);
    } finally {
      setBusy("");
    }
  }

  async function handleDeleteAccount() {
    setBusy("delete");
    try {
      await clearAllData();
      setConfirm(null);
      logout();
    } finally {
      setBusy("");
    }
  }

  return (
    <AppShell header={<PageHeader eyebrow="More" title="Settings" />}>
      <div className="space-y-4">
        <section className="space-y-3 rounded-2xl bg-card p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Profile</p>
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="settings-name">
              Your name
            </label>
            <input
              id="settings-name"
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitName}
              placeholder="Your name"
            />
            <p className="mt-1 text-[10.5px] text-muted-foreground">Used in your greeting. {user?.email || ""}</p>
          </div>
          <div>
            <label className="text-[12px] font-medium text-muted-foreground" htmlFor="settings-req">
              Default requirement %
            </label>
            <input
              id="settings-req"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              className={inputClass}
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              onBlur={commitRequirement}
            />
            <p className="mt-1 text-[10.5px] text-muted-foreground">New subjects start with this requirement.</p>
          </div>
          <button
            type="button"
            onClick={toggleDark}
            className="flex w-full items-center justify-between rounded-xl border border-border bg-background px-3.5 py-3 text-left"
          >
            <span className="flex items-center gap-2.5">
              <Moon size={16} className="text-brand" />
              <span className="text-[13.5px] font-medium text-foreground">Dark mode</span>
            </span>
            <span className={"relative h-6 w-11 rounded-full transition-colors " + (profile?.darkMode ? "bg-brand" : "bg-muted")}>
              <span
                className={
                  "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " +
                  (profile?.darkMode ? "left-[22px]" : "left-0.5")
                }
              />
            </span>
          </button>
        </section>

        <section className="space-y-2 rounded-2xl bg-card p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Your data</p>
          <SecondaryButton onClick={handleExport}>
            <Download size={16} />
            Export all data as JSON
          </SecondaryButton>
          <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />
          <SecondaryButton onClick={() => importRef.current?.click()} disabled={busy === "import"}>
            <Upload size={16} />
            {busy === "import" ? "Restoring…" : "Import from JSON"}
          </SecondaryButton>
          {importError ? (
            <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-[12px] font-medium text-danger">{importError}</p>
          ) : (
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              Importing replaces everything currently stored. Invalid files change nothing.
            </p>
          )}
        </section>

        <section className="space-y-2 rounded-2xl bg-card p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Account</p>
          <SecondaryButton onClick={() => logout()}>
            <LogOut size={16} />
            Sign out
          </SecondaryButton>
          <DangerButton onClick={() => setConfirm("clear")}>
            <Trash2 size={16} />
            Clear all my data
          </DangerButton>
          <DangerButton onClick={() => setConfirm("delete")}>
            <UserX size={16} />
            Delete my account
          </DangerButton>
        </section>

        <div className="flex items-start gap-2.5 rounded-2xl bg-brand-soft/50 px-4 py-3.5">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-brand" />
          <p className="text-[11.5px] leading-relaxed text-brand-deep/80">
            Your data is stored securely in your account.
          </p>
        </div>

        <p className="pb-2 text-center text-[10.5px] text-muted-foreground">Unimate · Your campus, in sync</p>
      </div>

      <Sheet
        open={confirm === "clear"}
        onOpenChange={(value) => {
          if (!value) setConfirm(null);
        }}
        title="Clear all my data?"
        description="Every subject, routine slot, attendance record and holiday is deleted. Your account stays and you start fresh."
      >
        <div className="space-y-2">
          <DangerButton onClick={handleClear} disabled={busy === "clear"}>
            {busy === "clear" ? "Clearing…" : "Yes, clear everything"}
          </DangerButton>
          <button
            type="button"
            onClick={() => setConfirm(null)}
            className="min-h-[48px] w-full rounded-xl text-[14px] font-medium text-muted-foreground"
          >
            Cancel
          </button>
        </div>
      </Sheet>

      <Sheet
        open={confirm === "delete"}
        onOpenChange={(value) => {
          if (!value) setConfirm(null);
        }}
        title="Delete my account?"
        description="This deletes every subject, routine slot, attendance record and holiday, then signs you out. Your login itself stays with your Base44 account."
      >
        <div className="space-y-2">
          <DangerButton onClick={handleDeleteAccount} disabled={busy === "delete"}>
            {busy === "delete" ? "Deleting…" : "Delete my data and sign out"}
          </DangerButton>
          <button
            type="button"
            onClick={() => setConfirm(null)}
            className="min-h-[48px] w-full rounded-xl text-[14px] font-medium text-muted-foreground"
          >
            Cancel
          </button>
        </div>
      </Sheet>
    </AppShell>
  );
}