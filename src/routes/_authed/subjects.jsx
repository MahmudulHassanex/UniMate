import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Plus } from "lucide-react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import SubjectCard from "@/components/SubjectCard";
import SubjectFormSheet, { DeleteSubjectDialog } from "@/components/SubjectFormSheet";
import EmptyState from "@/components/EmptyState";
import SkeletonCard from "@/components/SkeletonCard";
import { PrimaryButton } from "@/components/Buttons";
import { useTracker } from "@/hooks/useTracker";

export const Route = createFileRoute("/_authed/subjects")({ component: SubjectsPage });

function SubjectsPage() {
  const { profile, subjects, stats, holidays, isLoading } = useTracker();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const header = (
    <PageHeader
      eyebrow="Semester"
      title="Subjects"
      right={
        <button
          type="button"
          onClick={openAdd}
          aria-label="Add subject"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white shadow-[0_8px_20px_-12px_rgba(47,128,94,0.9)] transition-transform active:scale-95"
        >
          <Plus size={20} />
        </button>
      }
    />
  );

  if (isLoading) {
    return (
      <AppShell header={header}>
        <SkeletonCard rows={3} />
      </AppShell>
    );
  }

  return (
    <AppShell header={header}>
      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects yet"
          description="Add the subjects you're taking this semester, or import your timetable PDF from the Routine tab."
        >
          <PrimaryButton onClick={openAdd}>
            <Plus size={17} />
            Add your first subject
          </PrimaryButton>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              stats={stats.bySubject[subject.id]}
              onEdit={() => {
                setEditing(subject);
                setFormOpen(true);
              }}
              onDelete={() => setDeleting(subject)}
            />
          ))}
          <p className="pt-1 text-center text-[11px] text-muted-foreground">
            {holidays.length} holiday{holidays.length === 1 ? "" : "s"} excluded from lecture counts
          </p>
        </div>
      )}

      <SubjectFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        subject={editing}
        defaultRequirement={profile?.defaultRequirement ?? 75}
      />
      <DeleteSubjectDialog
        subject={deleting}
        open={!!deleting}
        onOpenChange={(value) => {
          if (!value) setDeleting(null);
        }}
        onDeleted={() => setDeleting(null)}
      />
    </AppShell>
  );
}