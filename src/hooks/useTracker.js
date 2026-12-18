import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { buildHolidaySet, computeStats, overallStats } from "@/lib/attendance";
import { toISODate } from "@/lib/dateUtils";

const items = (result) => (Array.isArray(result) ? result : result?.items ?? []);

export const trackerKeys = {
  profile: ["profile"],
  subjects: ["subjects"],
  slots: ["routine-slots"],
  records: ["attendance-records"],
  holidays: ["holidays"],
};

async function fetchProfile() {
  const existing = items(await base44.entities.Profile.list({ limit: 1 }));
  if (existing.length) return existing[0];
  return await base44.entities.Profile.create({ name: "", defaultRequirement: 75, darkMode: false });
}

export const profileQueryOptions = { queryKey: trackerKeys.profile, queryFn: fetchProfile };

export function useTracker() {
  const profileQuery = useQuery(profileQueryOptions);
  const subjectsQuery = useQuery({
    queryKey: trackerKeys.subjects,
    queryFn: async () => items(await base44.entities.Subject.list({ limit: 200 })),
  });
  const slotsQuery = useQuery({
    queryKey: trackerKeys.slots,
    queryFn: async () => items(await base44.entities.RoutineSlot.list({ limit: 500 })),
  });
  const recordsQuery = useQuery({
    queryKey: trackerKeys.records,
    queryFn: async () => items(await base44.entities.AttendanceRecord.list({ limit: 2000 })),
  });
  const holidaysQuery = useQuery({
    queryKey: trackerKeys.holidays,
    queryFn: async () => items(await base44.entities.Holiday.list({ limit: 500 })),
  });

  const profile = profileQuery.data ?? null;
  const subjects = subjectsQuery.data ?? [];
  const slots = slotsQuery.data ?? [];
  const records = recordsQuery.data ?? [];
  const holidays = holidaysQuery.data ?? [];

  const holidaySet = useMemo(() => buildHolidaySet(holidays), [holidays]);

  const stats = useMemo(() => {
    const bySubject = {};
    subjects.forEach((subject) => {
      bySubject[subject.id] = computeStats(subject, records, {
        slots,
        semesterStart: profile?.semesterStart,
        semesterEnd: profile?.semesterEnd,
        holidaySet,
        today: new Date(),
      });
    });
    return { bySubject, overall: overallStats(subjects, bySubject) };
  }, [subjects, records, slots, profile, holidaySet]);

  const markedTodayKeys = useMemo(() => {
    const today = toISODate(new Date());
    return new Set(
      records.filter((r) => r.date === today).map((r) => `${r.subject}|${r.startTime}`),
    );
  }, [records]);

  const isLoading =
    profileQuery.isLoading || subjectsQuery.isLoading || slotsQuery.isLoading || recordsQuery.isLoading || holidaysQuery.isLoading;

  const isError = profileQuery.isError || subjectsQuery.isError || recordsQuery.isError;

  return {
    profile,
    subjects,
    slots,
    records,
    holidays,
    stats,
    holidaySet,
    markedTodayKeys,
    isLoading,
    isError,
    isEmpty: !isLoading && subjects.length === 0,
  };
}