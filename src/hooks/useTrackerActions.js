import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { trackerKeys } from "@/hooks/useTracker";

export function useMarkAttendance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ date, subject, startTime, endTime, status }) => {
      const existing = await base44.entities.AttendanceRecord.filter({ date, subject, startTime });
      const record = existing[0];

      // One record per date + subject + start time: drop any duplicates a race left behind.
      for (const extra of existing.slice(1)) {
        await base44.entities.AttendanceRecord.delete(extra.id);
      }

      if (record && record.status === status) {
        await base44.entities.AttendanceRecord.delete(record.id);
        return null;
      }
      if (record) {
        await base44.entities.AttendanceRecord.update(record.id, { status, endTime: endTime || record.endTime });
        return record.id;
      }
      const created = await base44.entities.AttendanceRecord.create({ date, subject, startTime, endTime, status });
      return created.id;
    },
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: trackerKeys.records });
      const previous = queryClient.getQueryData(trackerKeys.records);

      queryClient.setQueryData(trackerKeys.records, (old = []) => {
        const index = old.findIndex(
          (r) => r.date === vars.date && r.subject === vars.subject && r.startTime === vars.startTime,
        );
        if (index === -1) {
          if (!vars.status) return old;
          return [...old, { id: `temp-${Date.now()}`, ...vars }];
        }
        if (!vars.status) return old.filter((_, i) => i !== index);
        const next = [...old];
        next[index] = { ...next[index], status: vars.status };
        return next;
      });

      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(trackerKeys.records, context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: trackerKeys.records });
    },
  });
}

export function useSaveProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, patch }) => {
      if (!id) return null;
      return await base44.entities.Profile.update(id, patch);
    },
    onMutate: async ({ patch }) => {
      await queryClient.cancelQueries({ queryKey: trackerKeys.profile });
      const previous = queryClient.getQueryData(trackerKeys.profile);
      queryClient.setQueryData(trackerKeys.profile, (old) => (old ? { ...old, ...patch } : old));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(trackerKeys.profile, context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: trackerKeys.profile });
    },
  });
}

export function useInvalidateTracker() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trackerKeys.subjects }),
      queryClient.invalidateQueries({ queryKey: trackerKeys.slots }),
      queryClient.invalidateQueries({ queryKey: trackerKeys.records }),
      queryClient.invalidateQueries({ queryKey: trackerKeys.holidays }),
      queryClient.invalidateQueries({ queryKey: trackerKeys.profile }),
    ]);
}