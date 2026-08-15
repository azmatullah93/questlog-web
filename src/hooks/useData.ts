import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type {
  DailyLogResponse,
  ScheduleBlockInput,
  SideQuest,
} from "../types/api";

export function useStats() {
  return useQuery({
    queryKey: ["stats", "summary"],
    queryFn: () => api.stats.summary(),
  });
}
export function useTimeseries(days = 30) {
  return useQuery({
    queryKey: ["stats", "timeseries", days],
    queryFn: () => api.stats.timeseries(days),
  });
}
export function useSchedule() {
  return useQuery({
    queryKey: ["schedule", "active"],
    queryFn: async () => {
      try {
        return await api.schedule.getActive();
      } catch (error) {
        if (
          error instanceof Error &&
          ["No active schedule template", "Not found"].includes(error.message)
        )
          return null;
        throw error;
      }
    },
  });
}
function invalidateSchedule(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["schedule"] });
  void qc.invalidateQueries({ queryKey: ["dailyLog"] });
}

export function useCreateScheduleBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ScheduleBlockInput) => api.schedule.createBlock(body),
    onSettled: () => invalidateSchedule(qc),
  });
}
export function useUpdateScheduleBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Partial<ScheduleBlockInput>;
    }) => api.schedule.updateBlock(id, body),
    onSettled: () => invalidateSchedule(qc),
  });
}

export function useDailyLog(date: string, enabled = true) {
  return useQuery({
    queryKey: ["dailyLog", date],
    queryFn: () => api.dailyLogs.getDay(date),
    enabled: !!date && enabled,
  });
}
export function useLearningPath() {
  return useQuery({
    queryKey: ["learningPath"],
    queryFn: () => api.learningPath.list(),
  });
}
export function useCurrentLearningTopic() {
  return useQuery({
    queryKey: ["learningPath", "current"],
    queryFn: () => api.learningPath.current(),
  });
}
export function useBadges() {
  return useQuery({ queryKey: ["badges"], queryFn: () => api.badges.list() });
}
function invalidateLearningPath(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ["learningPath"] });
  void qc.invalidateQueries({ queryKey: ["dailyLog"] });
  void qc.invalidateQueries({ queryKey: ["stats"] });
  void qc.invalidateQueries({ queryKey: ["badges"] });
}

export function useCreateLearningTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      name: string;
      description?: string;
      icon?: string;
      colorHex?: string;
    }) => api.learningPath.create(body),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useUpdateLearningTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Partial<{
        name: string;
        description: string;
        icon: string;
        colorHex: string;
      }>;
    }) => api.learningPath.update(id, body),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useReorderLearningPath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) => api.learningPath.reorder(orderedIds),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useLogLearningHours() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, hours }: { id: string; hours: number }) =>
      api.learningPath.logHours(id, hours),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useSetLearningHours() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, totalHours }: { id: string; totalHours: number }) =>
      api.learningPath.setHours(id, totalHours),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useCompleteLearningTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.learningPath.complete(id),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useUncompleteLearningTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.learningPath.uncomplete(id),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useDeleteLearningTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.learningPath.delete(id),
    onSettled: () => invalidateLearningPath(qc),
  });
}
export function useBossCurrent() {
  return useQuery({
    queryKey: ["bossBattles", "current"],
    queryFn: () => api.bossBattles.current(),
  });
}
export function useBossHistory() {
  return useQuery({
    queryKey: ["bossBattles", "history"],
    queryFn: () => api.bossBattles.history(),
  });
}
export function useSideQuests(date?: string) {
  return useQuery({
    queryKey: ["sideQuests", date],
    queryFn: () => api.sideQuests.list(date ? { date } : undefined),
  });
}
export function useImports() {
  return useQuery({ queryKey: ["imports"], queryFn: () => api.imports.list() });
}

export function useToggleBlock(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (blockId: string) => api.schedule.toggleBlock(date, blockId),
    onMutate: async (blockId) => {
      await qc.cancelQueries({ queryKey: ["dailyLog", date] });
      const prev = qc.getQueryData<DailyLogResponse>(["dailyLog", date]);
      if (prev) {
        const blocks = prev.blocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                completed: !b.completed,
                completion: b.completed
                  ? null
                  : {
                      id: "optimistic",
                      dailyLogId: prev.id,
                      blockId,
                      completedAt: new Date().toISOString(),
                      xpAwarded: b.baseXP,
                    },
              }
            : b,
        );
        qc.setQueryData(["dailyLog", date], { ...prev, blocks });
      }
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(["dailyLog", date], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["dailyLog", date] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

function invalidateDailyTimeline(
  qc: ReturnType<typeof useQueryClient>,
  date: string,
) {
  void qc.invalidateQueries({ queryKey: ["dailyLog", date] });
  void qc.invalidateQueries({ queryKey: ["stats"] });
}

export function useStartNextBlock(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (blockId: string) => api.schedule.startNext(date, blockId),
    onSettled: () => invalidateDailyTimeline(qc, date),
  });
}

export function useCreateCustomActivity(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      blockId,
      body,
    }: {
      blockId: string;
      body: {
        title: string;
        description?: string;
        category?: import("../types/api").BlockCategory;
        baseXP?: number;
      };
    }) => api.schedule.createCustom(date, blockId, body),
    onSettled: () => invalidateDailyTimeline(qc, date),
  });
}

export function useExtendTimelineEntry(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      blockId,
      body,
    }: {
      blockId: string;
      body: { minutes: number; collision: "SHIFT_LATER" | "OVERLAP" };
    }) => api.schedule.extend(date, blockId, body),
    onSettled: () => invalidateDailyTimeline(qc, date),
  });
}

export function useReorderTimeline(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      api.schedule.reorderTimeline(date, orderedIds),
    onError: () => invalidateDailyTimeline(qc, date),
  });
}

export function useDeleteTimelineBlock(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (blockId: string) => api.schedule.deleteBlock(date, blockId),
    onMutate: async (blockId) => {
      await qc.cancelQueries({ queryKey: ["dailyLog", date] });
      const prev = qc.getQueryData<DailyLogResponse>(["dailyLog", date]);
      if (prev) {
        qc.setQueryData<DailyLogResponse>(["dailyLog", date], {
          ...prev,
          blocks: prev.blocks.filter(
            (b) => b.id !== blockId && b.timelineEntryId !== blockId,
          ),
        });
      }
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(["dailyLog", date], ctx.prev);
    },
    onSettled: () => invalidateDailyTimeline(qc, date),
  });
}

export function useUpdateCounter(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      body,
    }: {
      key: string;
      body: { value?: string; increment?: number };
    }) => api.dailyLogs.updateCounter(date, key, body),
    onMutate: async ({ key, body }) => {
      if (body.increment === undefined) return undefined;
      await qc.cancelQueries({ queryKey: ["dailyLog", date] });
      const prev = qc.getQueryData<DailyLogResponse>(["dailyLog", date]);
      if (!prev) return undefined;
      const counters = [...prev.counters];
      const index = counters.findIndex((c) => c.key === key);
      const next = String(
        Math.max(
          0,
          (index >= 0 ? Number(counters[index]!.value) : 0) + body.increment,
        ),
      );
      if (index >= 0) counters[index] = { ...counters[index]!, value: next };
      else
        counters.push({
          key,
          value: next,
          updatedAt: new Date().toISOString(),
        });
      qc.setQueryData(["dailyLog", date], { ...prev, counters });
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["dailyLog", date], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["dailyLog", date] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

export function useUpdateNotes(date: string) {
  return useMutation({
    mutationFn: (notes: string) => api.dailyLogs.updateNotes(date, notes),
  });
}

export function useCompleteSideQuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.sideQuests.complete(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["sideQuests"] });
      const prev = qc.getQueriesData<SideQuest[]>({ queryKey: ["sideQuests"] });
      qc.setQueriesData<SideQuest[]>({ queryKey: ["sideQuests"] }, (old) =>
        old?.map((q) => (q.id === id ? { ...q, status: "DONE" as const } : q)),
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) for (const [k, v] of ctx.prev) qc.setQueryData(k, v);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["sideQuests"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

export function useDeleteSideQuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.sideQuests.delete(id),
    onSettled: () => qc.invalidateQueries({ queryKey: ["sideQuests"] }),
  });
}

export function useRevalidate(path: string[]) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: path });
}
