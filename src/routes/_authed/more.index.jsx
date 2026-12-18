import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, FlaskConical, Lock, Settings2, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { useTracker } from "@/hooks/useTracker";
import { formatDateRange } from "@/lib/dateUtils";

export const Route = createFileRoute("/_authed/more/")({ component: MorePage });

const LINKS = [
  {
    to: "/more/what-if",
    label: "What-if Lab",
    hint: "Simulate missing upcoming classes",
    Icon: FlaskConical,
  },
  {
    to: "/more/ask-ai",
    label: "Ask AI",
    hint: "Questions about your attendance",
    Icon: Sparkles,
  },
  {
    to: "/more/settings",
    label: "Settings",
    hint: "Profile, backup and account",
    Icon: Settings2,
  },
];

function MorePage() {
  const { user } = useAuth();
  const { profile, subjects, stats } = useTracker();
  const displayName = profile?.name || user?.full_name || "Student";

  return (
    <AppShell header={<PageHeader eyebrow="Unimate" title="More" />}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft font-heading text-[17px] font-semibold text-brand-deep">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-heading text-[15px] font-semibold text-foreground">{displayName}</p>
              <p className="truncate text-[11.5px] text-muted-foreground">{user?.email || ""}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Semester</p>
              <p className="mt-0.5 text-[11.5px] font-medium text-foreground">
                {profile?.semesterStart && profile?.semesterEnd
                  ? formatDateRange(profile.semesterStart, profile.semesterEnd)
                  : "Not set"}
              </p>
            </div>
            <div>
              <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Requirement</p>
              <p className="mt-0.5 text-[11.5px] font-medium text-foreground">
                {profile?.defaultRequirement ?? 75}% · {subjects.length} subjects
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-card shadow-card">
          {LINKS.map(({ to, label, hint, Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-[60px] items-center gap-3 px-4 py-3 transition-colors active:bg-muted/60"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-medium text-foreground">{label}</span>
                <span className="block text-[11px] text-muted-foreground">{hint}</span>
              </span>
              <ChevronRight size={16} className="text-muted-foreground/50" />
            </Link>
          ))}
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl bg-brand-soft/50 px-4 py-3.5">
          <Lock size={15} className="mt-0.5 shrink-0 text-brand" />
          <p className="text-[11.5px] leading-relaxed text-brand-deep/80">
            Your data is stored securely in your account. Only you can see your subjects, routine and attendance.
          </p>
        </div>

        <p className="pb-2 text-center text-[10.5px] text-muted-foreground">
          {stats.overall.conducted} classes tracked · Unimate · Your campus, in sync
        </p>
      </div>
    </AppShell>
  );
}