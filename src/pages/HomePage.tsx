import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateCustomActivity,
  useCreateScheduleBlock,
  useCurrentLearningTopic,
  useDailyLog,
  useDeleteTimelineBlock,
  useExtendTimelineEntry,
  useReorderTimeline,
  useSchedule,
  useStartNextBlock,
  useStats,
  useTimeseries,
  useToggleBlock,
  useUpdateCounter,
  useUpdateScheduleBlock,
} from "../hooks/useData";
import { api } from "../lib/api";
import { getErrorMessage } from "../lib/errors";
import type {
  BlockCategory,
  BlockWithStatus,
  DailyLogResponse,
  EarlyFinishOffer,
  StatsSummary,
  TimeseriesPoint,
} from "../types/api";
import { Modal } from "../components/ui/Modal";
import { SkeletonCard, SkeletonLine } from "../components/ui/Skeleton";
import { PageHeader } from "../components/layout/PageHeader";
import { useToast } from "../components/toast/ToastProvider";

const CATEGORY_COLORS: Record<string, string> = {
  DSA: "bg-teal-400",
  BUILD: "bg-teal-500",
  JOB_SEARCH: "bg-rose-400",
  STACK_LEARNING: "bg-violet-400",
  NETWORKING: "bg-coral-400",
  KICKOFF: "bg-amber-400",
  BONUS: "bg-amber-400",
  MEAL: "bg-emerald-400",
  BREAK: "bg-emerald-400",
};

function todayDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function formatTime(minutes: number) {
  const hour = Math.floor(minutes / 60);
  const minute = String(minutes % 60).padStart(2, "0");
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${minute} ${suffix}`;
}
function getMinutesNow() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
}
function toTimeString(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
function slugify(title: string) {
  return (
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "block"
  );
}
const BLOCK_CATEGORIES: BlockCategory[] = [
  "DSA",
  "JOB_SEARCH",
  "STACK_LEARNING",
  "NETWORKING",
  "BUILD",
  "KICKOFF",
  "BONUS",
  "MEAL",
  "BREAK",
];

export default function HomePage() {
  const date = todayDate();
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [now, setNow] = useState(getMinutesNow());
  const [earlyFinish, setEarlyFinish] = useState<EarlyFinishOffer | null>(null);
  const [customFor, setCustomFor] = useState<EarlyFinishOffer | null>(null);
  const [extendFor, setExtendFor] = useState<BlockWithStatus | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customXP, setCustomXP] = useState("15");
  const [customCategory, setCustomCategory] = useState<BlockCategory>("BUILD");
  const [extendMinutes, setExtendMinutes] = useState("30");
  const [extendCollision, setExtendCollision] = useState<
    "SHIFT_LATER" | "OVERLAP"
  >("SHIFT_LATER");
  const {
    data: schedule,
    isPending: schedulePending,
    isError: scheduleError,
  } = useSchedule();
  const {
    data: dailyLog,
    isPending: dayPending,
    isError: dayError,
  } = useDailyLog(date, Boolean(schedule?.blocks.length));
  const { data: stats, isPending: statsPending } = useStats();
  const { data: timeseries, isPending: timeseriesPending } = useTimeseries(7);
  const {
    data: currentTopic,
    isPending: currentTopicPending,
    isError: currentTopicError,
  } = useCurrentLearningTopic();
  const toggleBlock = useToggleBlock(date);
  const startNext = useStartNextBlock(date);
  const createCustom = useCreateCustomActivity(date);
  const extendEntry = useExtendTimelineEntry(date);
  const updateCounter = useUpdateCounter(date);
  const reorderTimeline = useReorderTimeline(date);
  const deleteBlock = useDeleteTimelineBlock(date);
  const createScheduleBlock = useCreateScheduleBlock();
  const updateScheduleBlock = useUpdateScheduleBlock();
  const { push } = useToast();
  const [deleteFor, setDeleteFor] = useState<BlockWithStatus | null>(null);
  const [editFor, setEditFor] = useState<BlockWithStatus | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editor, setEditor] = useState({
    title: "",
    description: "",
    startTime: "09:00",
    endTime: "10:00",
    category: "BUILD" as BlockCategory,
    baseXP: "15",
    isRestBlock: false,
    isDynamic: false,
    counterLabel: "",
  });
  const timelineSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const hasSchedule = Boolean(schedule?.blocks.length);
  const manualMode =
    new URLSearchParams(location.search).get("mode") === "manual";

  useEffect(() => {
    const timer = window.setInterval(() => setNow(getMinutesNow()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (
    schedulePending ||
    statsPending ||
    timeseriesPending ||
    currentTopicPending ||
    (hasSchedule && dayPending)
  )
    return <HomeSkeleton />;
  if (scheduleError || currentTopicError || (hasSchedule && dayError))
    return <ErrorState />;
  if (!hasSchedule)
    return manualMode ? (
      <ManualScheduleForm onDone={() => navigate("/", { replace: true })} />
    ) : (
      <EmptyScheduleState />
    );

  const blocks = dailyLog?.blocks ?? [];
  const current = blocks.find(
    (block) => block.startTime <= now && block.endTime > now,
  );
  const nextWork = blocks.find(
    (block) => block.startTime > now && !block.isRestBlock,
  );
  const toggle = (id: string) =>
    toggleBlock.mutate(id, {
      onSuccess: (response) => {
        if (response.earlyFinish) setEarlyFinish(response.earlyFinish);
        if (response.learningHoursApplied && dailyLog?.learningTopic) {
          const hours = Math.round(response.learningHoursApplied * 10) / 10;
          push("success", {
            message: `+${hours}h logged to ${dailyLog.learningTopic.name}`,
          });
        }
      },
    });
  const extend = (block: BlockWithStatus) => setExtendFor(block);
  const runStartNext = () => {
    if (!earlyFinish) return;
    startNext.mutate(earlyFinish.sourceBlockId ?? earlyFinish.timelineEntryId, {
      onSuccess: () => setEarlyFinish(null),
    });
  };
  const openCustom = () => {
    setCustomTitle("");
    setCustomDescription("");
    setCustomXP("15");
    setCustomFor(earlyFinish);
    setEarlyFinish(null);
  };
  const runCustom = (event: React.FormEvent) => {
    event.preventDefault();
    if (!customFor || !customTitle.trim()) return;
    createCustom.mutate(
      {
        blockId: customFor.sourceBlockId ?? customFor.timelineEntryId,
        body: {
          title: customTitle.trim(),
          description: customDescription,
          category: customCategory,
          baseXP: Number(customXP),
        },
      },
      { onSuccess: () => setCustomFor(null) },
    );
  };
  const runExtend = (event: React.FormEvent) => {
    event.preventDefault();
    if (!extendFor) return;
    extendEntry.mutate(
      {
        blockId: extendFor.sourceBlockId ?? extendFor.timelineEntryId,
        body: { minutes: Number(extendMinutes), collision: extendCollision },
      },
      { onSuccess: () => setExtendFor(null) },
    );
  };
  const handleTimelineDragEnd = (event: DragEndEvent) => {
    const { active: dragged, over } = event;
    if (!over || dragged.id === over.id) return;
    const oldIndex = blocks.findIndex(
      (block) => block.timelineEntryId === dragged.id,
    );
    const newIndex = blocks.findIndex(
      (block) => block.timelineEntryId === over.id,
    );
    const next = arrayMove(blocks, oldIndex, newIndex);
    qc.setQueryData<DailyLogResponse>(["dailyLog", date], (prev) =>
      prev ? { ...prev, blocks: next } : prev,
    );
    reorderTimeline.mutate(
      next.map((block) => block.timelineEntryId),
      { onError: () => qc.invalidateQueries({ queryKey: ["dailyLog", date] }) },
    );
  };
  const confirmDeleteBlock = () => {
    if (!deleteFor) return;
    deleteBlock.mutate(deleteFor.timelineEntryId, {
      onSuccess: () => setDeleteFor(null),
    });
  };
  const openAdd = () => {
    setEditFor(null);
    setEditor({
      title: "",
      description: "",
      startTime: "09:00",
      endTime: "10:00",
      category: "BUILD",
      baseXP: "15",
      isRestBlock: false,
      isDynamic: false,
      counterLabel: "",
    });
    setAddOpen(true);
  };
  const openEdit = (block: BlockWithStatus) => {
    setEditFor(block);
    let title = block.title;
    if (block.isDynamic) {
      const topicName = dailyLog?.learningTopic?.name;
      if (topicName) {
        const suffix = ` — ${topicName}`;
        while (title.endsWith(suffix)) {
          title = title.slice(0, title.length - suffix.length);
        }
      }
      if (title === "No active topic — add one") {
        title = block.key.replace(/-/g, " ");
      }
    }
    setEditor({
      title,
      description: block.description,
      startTime: toTimeString(block.startTime),
      endTime: toTimeString(block.endTime),
      category: block.category,
      baseXP: String(block.baseXP),
      isRestBlock: block.isRestBlock,
      isDynamic: block.isDynamic,
      counterLabel: block.counterLabel ?? block.counterKey ?? "",
    });
    setAddOpen(true);
  };
  const submitEditor = async (event: React.FormEvent) => {
    event.preventDefault();
    const startTime = toMinutes(editor.startTime);
    const endTime = toMinutes(editor.endTime);
    if (endTime <= startTime) {
      push("error", { message: "End time must be after the start time" });
      return;
    }
    const counterLabel = editor.counterLabel.trim();
    const body = {
      key: slugify(editor.title),
      title: editor.title.trim(),
      description: editor.description.trim(),
      startTime,
      endTime,
      category: editor.category,
      baseXP: Number(editor.baseXP) || 0,
      isRestBlock: editor.isRestBlock,
      isDynamic: editor.isDynamic,
      counterKey: counterLabel ? slugify(counterLabel) : null,
      counterLabel: counterLabel || null,
    };
    try {
      if (editFor) {
        await updateScheduleBlock.mutateAsync({
          id: editFor.sourceBlockId!,
          body,
        });
      } else {
        await createScheduleBlock.mutateAsync(body);
      }
      setAddOpen(false);
    } catch (error) {
      push("error", {
        message: getErrorMessage(error, "Could not save the block"),
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your home base for the day: see what to do now, complete the full timeline, and keep momentum visible."
      />
      <RightNowCard
        block={current}
        nextWork={nextWork}
        now={now}
        onComplete={toggle}
        onExtend={extend}
      />
      <section aria-labelledby="timeline-heading" className="space-y-3">
        <h2
          id="timeline-heading"
          className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-slate-400"
        >
          Today’s full timeline{" "}
          <span className="font-mono text-[10px] normal-case tracking-normal text-slate-500">
            (drag to reorder)
          </span>
        </h2>
        <div className="flex justify-end -mt-1">
          <button
            type="button"
            onClick={openAdd}
            className="min-h-9 rounded-lg bg-gold-500/15 px-3 text-xs font-semibold text-gold-400 hover:bg-gold-500/25"
          >
            + Add block
          </button>
        </div>
        <DndContext
          sensors={timelineSensors}
          collisionDetection={closestCenter}
          onDragEnd={handleTimelineDragEnd}
        >
          <SortableContext
            items={blocks.map((block) => block.timelineEntryId)}
            strategy={verticalListSortingStrategy}
          >
            <div className="divide-y divide-surface-700 overflow-hidden rounded-2xl border border-surface-700 bg-surface-800">
              {blocks.map((block) => (
                <SortableTimelineRow
                  key={block.timelineEntryId}
                  block={block}
                  now={now}
                  onToggle={toggle}
                  counterValue={
                    block.counterKey
                      ? dailyLog?.counters.find(
                          (c) => c.key === block.counterKey,
                        )?.value
                      : undefined
                  }
                  onCounter={(key, increment) =>
                    updateCounter.mutate({ key, body: { increment } })
                  }
                  onExtend={extend}
                  onEdit={openEdit}
                  onDelete={setDeleteFor}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </section>
      <DailyStatsStrip
        dailyXp={dailyLog?.xpEarnedToday ?? 0}
        stats={stats}
        timeseries={timeseries ?? []}
      />
      <LearningPathCard
        current={currentTopic?.status === "ACTIVE" ? currentTopic.topic : null}
      />
      <Modal
        open={Boolean(earlyFinish)}
        onClose={() => setEarlyFinish(null)}
        title="You finished early"
      >
        <p className="text-sm leading-6 text-slate-300">
          You have{" "}
          <strong className="text-white">
            {earlyFinish?.remainingMinutes} minutes
          </strong>{" "}
          left in this block
          {earlyFinish?.nextEntry
            ? ` before ${earlyFinish.nextEntry.title}`
            : "."}
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!earlyFinish?.nextEntry || startNext.isPending}
            onClick={runStartNext}
            className="min-h-11 rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950 disabled:opacity-40"
          >
            {startNext.isPending ? "Starting next..." : "Start next now"}
          </button>
          <button
            type="button"
            onClick={openCustom}
            className="min-h-11 rounded-xl border border-surface-600 px-4 text-sm font-semibold text-slate-200 hover:border-gold-400"
          >
            Create a custom activity
          </button>
          <button
            type="button"
            onClick={() => setEarlyFinish(null)}
            className="min-h-11 rounded-xl px-4 text-sm text-slate-500 hover:text-white"
          >
            Keep the schedule
          </button>
        </div>
      </Modal>
      <Modal
        open={Boolean(customFor)}
        onClose={() => setCustomFor(null)}
        title="Use the remaining time"
      >
        <form onSubmit={runCustom} className="space-y-4">
          <p className="text-sm text-slate-400">
            This activity will run from{" "}
            {customFor ? formatTime(customFor.finishMinute) : "now"} to{" "}
            {customFor
              ? formatTime(customFor.originalEndTime)
              : "the block end"}
            .
          </p>
          <label className="block text-sm text-slate-300">
            Activity title
            <input
              required
              value={customTitle}
              onChange={(event) => setCustomTitle(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Description
            <textarea
              value={customDescription}
              onChange={(event) => setCustomDescription(event.target.value)}
              className="mt-2 min-h-20 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 py-2 text-base text-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm text-slate-300">
              Category
              <select
                value={customCategory}
                onChange={(event) =>
                  setCustomCategory(event.target.value as BlockCategory)
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
              >
                {[
                  "BUILD",
                  "DSA",
                  "JOB_SEARCH",
                  "STACK_LEARNING",
                  "NETWORKING",
                  "BONUS",
                ].map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              XP reward
              <input
                type="number"
                min="0"
                max="500"
                value={customXP}
                onChange={(event) => setCustomXP(event.target.value)}
                className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 font-mono text-base text-white"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={createCustom.isPending}
            className="min-h-11 w-full rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950 disabled:opacity-50"
          >
            {createCustom.isPending
              ? "Creating activity..."
              : "Create custom activity"}
          </button>
        </form>
      </Modal>
      <Modal
        open={Boolean(extendFor)}
        onClose={() => setExtendFor(null)}
        title="Extend this block"
      >
        <form onSubmit={runExtend} className="space-y-4">
          <p className="text-sm text-slate-400">
            Add time to{" "}
            <strong className="text-white">{extendFor?.title}</strong>. The
            recurring schedule will not change.
          </p>
          <label className="block text-sm text-slate-300">
            Additional minutes
            <input
              type="number"
              min="1"
              max="480"
              value={extendMinutes}
              onChange={(event) => setExtendMinutes(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 font-mono text-base text-white"
            />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-slate-300">
              When later blocks are affected
            </legend>
            <label className="flex min-h-11 items-center gap-2 text-sm text-slate-300">
              <input
                type="radio"
                checked={extendCollision === "SHIFT_LATER"}
                onChange={() => setExtendCollision("SHIFT_LATER")}
              />{" "}
              Shift later blocks
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-slate-300">
              <input
                type="radio"
                checked={extendCollision === "OVERLAP"}
                onChange={() => setExtendCollision("OVERLAP")}
              />{" "}
              Allow overlap
            </label>
          </fieldset>
          {extendCollision === "OVERLAP" && (
            <p className="rounded-lg bg-coral-400/10 p-3 text-xs text-coral-400">
              Later blocks may overlap this block on today’s timeline.
            </p>
          )}
          <button
            type="submit"
            disabled={extendEntry.isPending}
            className="min-h-11 w-full rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950 disabled:opacity-50"
          >
            {extendEntry.isPending ? "Extending..." : "Extend block"}
          </button>
        </form>
      </Modal>
      <Modal
        open={Boolean(deleteFor)}
        onClose={() => setDeleteFor(null)}
        title="Delete this block from today?"
      >
        <p className="text-sm leading-6 text-slate-400">
          <strong className="text-white">{deleteFor?.title}</strong> (
          {deleteFor ? formatTime(deleteFor.startTime) : ""} –{" "}
          {deleteFor ? formatTime(deleteFor.endTime) : ""}) will be removed from
          today’s timeline. Your recurring schedule is not changed
          {deleteFor?.isCustom ? "" : " — it will reappear tomorrow"}. Its
          completed status and XP for today will be removed.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setDeleteFor(null)}
            className="min-h-11 rounded-xl border border-surface-600 px-4 text-sm font-semibold text-slate-300 hover:border-slate-400"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleteBlock.isPending}
            onClick={confirmDeleteBlock}
            className="min-h-11 rounded-xl bg-coral-400 px-4 text-sm font-semibold text-surface-950 hover:bg-coral-300 disabled:opacity-50"
          >
            {deleteBlock.isPending ? "Deleting..." : "Delete block"}
          </button>
        </div>
      </Modal>
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={editFor ? `Edit ${editFor.title}` : "Add a block"}
      >
        <form onSubmit={submitEditor} className="space-y-4">
          <label className="block text-sm text-slate-300">
            Block title
            <input
              required
              value={editor.title}
              onChange={(e) => setEditor({ ...editor, title: e.target.value })}
              placeholder="Deep work"
              className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm text-slate-300">
              Start
              <input
                type="time"
                required
                value={editor.startTime}
                onChange={(e) =>
                  setEditor({ ...editor, startTime: e.target.value })
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 font-mono text-base text-white"
              />
            </label>
            <label className="block text-sm text-slate-300">
              End
              <input
                type="time"
                required
                value={editor.endTime}
                onChange={(e) =>
                  setEditor({ ...editor, endTime: e.target.value })
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 font-mono text-base text-white"
              />
            </label>
          </div>
          <label className="block text-sm text-slate-300">
            Category
            <select
              value={editor.category}
              onChange={(e) =>
                setEditor({
                  ...editor,
                  category: e.target.value as BlockCategory,
                })
              }
              className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
            >
              {BLOCK_CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm text-slate-300">
              XP reward
              <input
                type="number"
                min="0"
                max="500"
                value={editor.baseXP}
                onChange={(e) =>
                  setEditor({ ...editor, baseXP: e.target.value })
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 font-mono text-base text-white"
              />
            </label>
            <div className="flex flex-col justify-end gap-1 pb-1">
              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-surface-600 bg-surface-900 px-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={editor.isRestBlock}
                  onChange={(e) =>
                    setEditor({ ...editor, isRestBlock: e.target.checked })
                  }
                />{" "}
                Rest block (no XP)
              </label>
              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-surface-600 bg-surface-900 px-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={editor.isDynamic}
                  onChange={(e) =>
                    setEditor({ ...editor, isDynamic: e.target.checked })
                  }
                />{" "}
                Dynamic (learning topic)
              </label>
            </div>
          </div>
          <label className="block text-sm text-slate-300">
            Description
            <textarea
              value={editor.description}
              onChange={(e) =>
                setEditor({ ...editor, description: e.target.value })
              }
              className="mt-2 min-h-20 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 py-2 text-base text-white"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Counter label (optional)
            <input
              value={editor.counterLabel}
              onChange={(e) =>
                setEditor({ ...editor, counterLabel: e.target.value })
              }
              placeholder="e.g. Push-ups, applications sent"
              className="mt-2 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
            />
          </label>
          <p className="text-xs leading-5 text-slate-500">
            Adding a counter shows a −/+ tally on this block. The count is
            tracked per day and added to your lifetime stats.
          </p>
          <button
            type="submit"
            disabled={
              createScheduleBlock.isPending || updateScheduleBlock.isPending
            }
            className="min-h-11 w-full rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950 hover:bg-gold-400 disabled:opacity-50"
          >
            {createScheduleBlock.isPending || updateScheduleBlock.isPending
              ? "Saving..."
              : editFor
                ? "Save changes"
                : "Add block"}
          </button>
        </form>
      </Modal>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-5">
      <SkeletonCard className="h-16" />
      <SkeletonCard className="h-64">
        <SkeletonLine width="w-1/3" />
        <SkeletonLine width="w-2/3" className="mt-5" />
        <SkeletonLine width="w-1/2" className="mt-3" />
      </SkeletonCard>
      <SkeletonCard className="h-96" />
    </div>
  );
}
function ErrorState() {
  return (
    <div className="rounded-2xl border border-coral-400/30 bg-surface-800 p-8 text-center">
      <h1 className="font-display text-xl font-semibold text-white">
        Today’s board is unavailable
      </h1>
      <p className="mt-2 text-sm text-slate-400">
        I couldn’t load your schedule. Refresh and try again.
      </p>
    </div>
  );
}
function EmptyScheduleState() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <section className="w-full max-w-xl rounded-2xl border border-surface-700 bg-surface-800 p-6 text-center sm:p-8">
        <PageHeader
          title="Your schedule is empty"
          description="Import a document or add your first block manually to start your day."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            to="/imports"
            className="min-h-12 rounded-xl bg-gold-500 px-4 py-3 font-semibold text-center text-surface-950 hover:bg-gold-400 focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            Import a document
          </Link>
          <Link
            to="/?mode=manual"
            className="min-h-12 rounded-xl border border-surface-600 px-4 py-3 text-center font-semibold text-slate-200 hover:border-gold-400 hover:text-white focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            Add your first block manually
          </Link>
        </div>
      </section>
    </div>
  );
}

function RightNowCard({
  block,
  nextWork,
  now,
  onComplete,
  onExtend,
}: {
  block: BlockWithStatus | undefined;
  nextWork: BlockWithStatus | undefined;
  now: number;
  onComplete: (id: string) => void;
  onExtend: (block: BlockWithStatus) => void;
}) {
  const onClock = now >= 540 && now < 1380;
  const remainingSeconds = block
    ? Math.max(0, Math.ceil((block.endTime - now) * 60))
    : 0;
  const progress = block
    ? Math.max(
        0,
        Math.min(1, (block.endTime - now) / (block.endTime - block.startTime)),
      )
    : 0;
  if (!block) {
    const message = !onClock
      ? nextWork
        ? `Off the clock — see you at ${formatTime(nextWork.startTime)}`
        : "Off the clock"
      : nextWork
        ? `Next up: ${nextWork.title} at ${formatTime(nextWork.startTime)}`
        : "No more work blocks today";
    return (
      <section className="rounded-2xl border border-surface-700 bg-surface-800 p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500">
          Right now
        </p>
        <h2 className="mt-3 font-display text-2xl font-semibold text-white sm:text-3xl">
          {message}
        </h2>
        <p className="mt-3 text-sm text-slate-400">
          Your next scheduled move will appear here.
        </p>
      </section>
    );
  }
  return (
    <section className="now-highlight rounded-2xl border border-gold-500/40 bg-surface-800 p-6 shadow-[0_0_30px_rgba(240,192,64,0.08)] sm:p-8">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-400">
            Right now
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${CATEGORY_COLORS[block.category] ?? "bg-gold-400"}`}
            />
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              {block.category.replace("_", " ")}
            </span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
            {block.title}
          </h2>
          {block.description && (
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
              {block.description}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <span className="font-mono text-sm font-semibold text-gold-400">
              +{block.baseXP} XP
            </span>
            <span className="text-xs text-slate-500">
              Ends {formatTime(block.endTime)}
            </span>
          </div>
        </div>
        <CountdownRing progress={progress} seconds={remainingSeconds} />
      </div>
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={() => onComplete(block.id)}
          disabled={block.completed}
          className="min-h-12 flex-1 rounded-xl bg-gold-500 px-5 py-3 font-display font-semibold text-surface-950 hover:bg-gold-400 disabled:bg-teal-400 focus-visible:ring-2 focus-visible:ring-gold-400"
        >
          {block.completed ? "Completed" : "Mark complete"}
        </button>
        {!block.completed && (
          <button
            type="button"
            onClick={() => onExtend(block)}
            className="min-h-12 rounded-xl border border-surface-600 px-4 text-sm font-semibold text-slate-300 hover:border-gold-400 hover:text-white"
          >
            Extend
          </button>
        )}
      </div>
    </section>
  );
}

function CountdownRing({
  progress,
  seconds,
}: {
  progress: number;
  seconds: number;
}) {
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, "0");
  return (
    <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">
      <svg
        className="h-full w-full -rotate-90"
        viewBox="0 0 80 80"
        role="img"
        aria-label={`${minutes} minutes and ${remainder} seconds remaining`}
      >
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,.08)"
          strokeWidth="6"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#f0c040"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center font-mono text-sm font-semibold text-white">
        <span>
          {minutes}:{remainder}
        </span>
        <span className="text-[9px] uppercase tracking-wider text-slate-500">
          left
        </span>
      </span>
    </div>
  );
}

function SortableTimelineRow({
  block,
  now,
  onToggle,
  onCounter,
  counterValue,
  onExtend,
  onEdit,
  onDelete,
}: {
  block: BlockWithStatus;
  now: number;
  onToggle: (id: string) => void;
  onCounter: (key: string, increment: number) => void;
  counterValue: string | undefined;
  onExtend: (block: BlockWithStatus) => void;
  onEdit: (block: BlockWithStatus) => void;
  onDelete: (block: BlockWithStatus) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.timelineEntryId });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const isCurrent = block.startTime <= now && block.endTime > now;
  const isLearningBlock =
    block.category === "STACK_LEARNING" ||
    (block.category === "BUILD" && block.isDynamic);
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-4 ${isDragging ? "z-10 relative opacity-70 shadow-2xl" : ""} ${isCurrent ? "bg-gold-500/10" : ""} ${block.completed ? "opacity-55" : ""} ${block.overlaps ? "border-s-2 border-coral-400" : ""}`}
    >
      <button
        type="button"
        aria-label={`Reorder ${block.title}`}
        {...attributes}
        {...listeners}
        className="flex h-9 w-6 shrink-0 cursor-grab items-center justify-center rounded-lg text-slate-600 hover:bg-surface-700 hover:text-white"
      >
        ⠿
      </button>
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${CATEGORY_COLORS[block.category] ?? "bg-slate-500"}`}
      />
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-medium ${block.completed ? "text-slate-500 line-through" : "text-white"}`}
        >
          {block.title}
          {block.isCustom && (
            <span className="ms-2 text-[10px] uppercase tracking-wider text-violet-400">
              Custom
            </span>
          )}
        </p>
        <p className="mt-1 font-mono text-[11px] text-slate-500">
          {formatTime(block.startTime)} – {formatTime(block.endTime)}
          {block.overlaps && (
            <span className="ms-2 text-coral-400">Overlaps</span>
          )}
        </p>
        {isLearningBlock && (
          <Link
            to="/learning-path"
            className="mt-1 inline-block text-[11px] font-semibold text-gold-400 hover:underline"
          >
            Open Learning Path
          </Link>
        )}
      </div>
      {block.counterKey && !block.isRestBlock && (
        <div
          title="Tracked per day and counted on your stats"
          className="flex shrink-0 flex-col items-center gap-1 rounded-lg border border-surface-700 bg-surface-900/70 px-2 py-1"
        >
          <span className="max-w-24 truncate text-[9px] uppercase tracking-wider text-slate-500">
            {block.counterLabel ?? block.counterKey}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Decrease count"
              disabled={!counterValue || Number(counterValue) <= 0}
              onClick={() => onCounter(block.counterKey!, -1)}
              className="flex h-6 w-6 items-center justify-center rounded-md bg-surface-700 text-slate-300 hover:bg-surface-600 hover:text-white disabled:opacity-30"
            >
              −
            </button>
            <span className="min-w-[2ch] text-center font-mono text-sm font-bold text-gold-400">
              {counterValue ?? 0}
            </span>
            <button
              type="button"
              aria-label="Increase count"
              onClick={() => onCounter(block.counterKey!, 1)}
              className="flex h-6 w-6 items-center justify-center rounded-md bg-surface-700 text-slate-300 hover:bg-surface-600 hover:text-white"
            >
              +
            </button>
          </div>
        </div>
      )}
      {!block.completed && (
        <button
          type="button"
          onClick={() => onExtend(block)}
          className="min-h-9 rounded-lg px-2 text-xs font-semibold text-slate-400 hover:text-gold-400"
        >
          Extend
        </button>
      )}
      {!block.isCustom && (
        <button
          type="button"
          onClick={() => onEdit(block)}
          className="min-h-9 rounded-lg px-2 text-xs font-semibold text-slate-400 hover:text-gold-400"
        >
          Edit
        </button>
      )}
      <button
        type="button"
        onClick={() => onDelete(block)}
        aria-label={`Delete ${block.title} from today`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-coral-400/10 hover:text-coral-400"
      >
        ✕
      </button>
      <button
        type="button"
        onClick={() => onToggle(block.sourceBlockId ?? block.timelineEntryId)}
        aria-label={`${block.completed ? "Uncomplete" : "Complete"} ${block.title}`}
        aria-pressed={block.completed}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${block.completed ? "border-teal-400 bg-teal-400 text-surface-950" : "border-surface-600 text-transparent hover:border-teal-400"}`}
      >
        ✓
      </button>
    </div>
  );
}

function DailyStatsStrip({
  dailyXp,
  stats,
  timeseries,
}: {
  dailyXp: number;
  stats: StatsSummary | undefined;
  timeseries: TimeseriesPoint[];
}) {
  const loggedDays = timeseries.filter(
    (point) => point.blocksCompleted > 0,
  ).length;
  return (
    <section
      aria-label="Today’s stats"
      className="rounded-2xl border border-surface-700 bg-surface-800 p-4"
    >
      <div className="grid grid-cols-3 divide-x divide-surface-700">
        {[
          ["Today’s XP", `+${dailyXp}`],
          ["Current streak", `${stats?.currentStreak ?? 0}`],
          ["Days this week", `${loggedDays}/7`],
        ].map(([label, value]) => (
          <div key={label} className="text-center">
            <p className="font-display text-xl font-semibold text-white">
              {value}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
              {label}
            </p>
          </div>
        ))}
      </div>
      <Link
        to="/stats"
        className="mt-4 block text-center text-xs font-semibold text-gold-400 hover:underline"
      >
        View full stats →
      </Link>
    </section>
  );
}

function LearningPathCard({
  current,
}: {
  current: import("../types/api").LearningTopic | null;
}) {
  return (
    <section className="rounded-2xl border border-surface-700 bg-surface-800 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-400">
            Active learning topic
          </p>
          <h2 className="mt-2 font-display text-xl font-semibold text-white">
            {current
              ? `${current.icon} ${current.name}`
              : "No active topic — add one"}
          </h2>
          {current ? (
            <p className="mt-1 text-sm text-slate-400">
              {current.totalHoursLogged.toFixed(1)}h logged ·{" "}
              {current.unlockedCount}/{current.totalNodes} skill nodes unlocked
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-500">
              Your learning blocks are ready when you add the next chapter.
            </p>
          )}
        </div>
        <Link
          to="/learning-path"
          className="shrink-0 text-xs font-semibold text-gold-400 hover:underline"
        >
          Open Learning Path
        </Link>
      </div>
    </section>
  );
}

function ManualScheduleForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const minutes = (value: string) => {
    const [hours, minute] = value.split(":").map(Number);
    return hours * 60 + minute;
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const start = minutes(startTime);
    const end = minutes(endTime);
    if (!title.trim() || end <= start) {
      setError("Enter a title and an end time after the start time.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.schedule.bulkCreateBlocks([
        {
          key: title
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
          title: title.trim(),
          startTime: start,
          endTime: end,
          category: "BUILD",
          baseXP: 15,
          isRestBlock: false,
        },
      ]);
      await qc.invalidateQueries({ queryKey: ["schedule"] });
      onDone();
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Could not create the block.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Your schedule is empty"
        description="Add your first block manually to start building your day."
      />
      <form
        onSubmit={submit}
        className="space-y-4 rounded-2xl border border-surface-700 bg-surface-800 p-5"
      >
        <label className="block text-sm text-slate-300">
          Block title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="mt-2 w-full rounded-lg border border-surface-600 bg-surface-900 px-3 py-3 text-base text-white"
            required
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-slate-300">
            Start
            <input
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              className="mt-2 w-full rounded-lg border border-surface-600 bg-surface-900 px-3 py-3 text-base text-white"
            />
          </label>
          <label className="block text-sm text-slate-300">
            End
            <input
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              className="mt-2 w-full rounded-lg border border-surface-600 bg-surface-900 px-3 py-3 text-base text-white"
            />
          </label>
        </div>
        {error && <p className="text-sm text-coral-400">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="min-h-12 w-full rounded-xl bg-gold-500 px-4 py-3 font-semibold text-surface-950 disabled:opacity-50"
        >
          {saving ? "Adding block..." : "Add first block"}
        </button>
      </form>
      <Link
        to="/imports"
        className="mt-3 block text-center text-sm font-semibold text-gold-400 hover:underline"
      >
        Import a full schedule instead
      </Link>
    </div>
  );
}
