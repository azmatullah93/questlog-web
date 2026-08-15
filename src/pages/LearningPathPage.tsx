import { useState } from "react";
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
import type { LearningTopic } from "../types/api";
import {
  useCompleteLearningTopic,
  useCreateLearningTopic,
  useDeleteLearningTopic,
  useLearningPath,
  useLogLearningHours,
  useReorderLearningPath,
  useSetLearningHours,
  useUncompleteLearningTopic,
  useUpdateLearningTopic,
} from "../hooks/useData";
import { PageHeader } from "../components/layout/PageHeader";
import { SkeletonCard } from "../components/ui/Skeleton";
import { Modal } from "../components/ui/Modal";

const COLORS = [
  "#3178c6",
  "#61dafb",
  "#f59e0b",
  "#336791",
  "#10b981",
  "#8b5cf6",
  "#ec4899",
  "#fbbf24",
];
const EMOJIS = [
  "📚",
  "💻",
  "🧠",
  "⚛️",
  "🏗️",
  "🗄️",
  "☁️",
  "🧪",
  "🎯",
  "🚀",
  "⚡",
  "🔧",
  "📊",
  "🌐",
];

export default function LearningPathPage() {
  const { data, isPending, isError, error } = useLearningPath();
  const qc = useQueryClient();
  const create = useCreateLearningTopic();
  const update = useUpdateLearningTopic();
  const remove = useDeleteLearningTopic();
  const reorder = useReorderLearningPath();
  const logHours = useLogLearningHours();
  const setTopicHours = useSetLearningHours();
  const complete = useCompleteLearningTopic();
  const uncomplete = useUncompleteLearningTopic();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmTopic, setConfirmTopic] = useState<LearningTopic | null>(null);
  const [deleteTopic, setDeleteTopic] = useState<LearningTopic | null>(null);
  const [hours, setHours] = useState("1");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    icon: "📚",
    colorHex: "#6366f1",
  });
  const [pageError, setPageError] = useState<string | null>(null);

  if (isPending) return <LearningPathSkeleton />;
  if (isError || !data)
    return (
      <div className="rounded-2xl border border-coral-400/30 bg-surface-800 p-8 text-center">
        <h1 className="font-display text-xl font-semibold text-white">
          Learning path unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {error instanceof Error ? error.message : "Refresh to try again."}
        </p>
      </div>
    );

  const done = data.filter((topic) => topic.status === "DONE");
  const active = data.find((topic) => topic.status === "ACTIVE");
  const queued = data.filter((topic) => topic.status === "QUEUED");

  const handleDragEnd = (event: DragEndEvent) => {
    const { active: dragged, over } = event;
    if (!over || dragged.id === over.id) return;
    const oldIndex = queued.findIndex((topic) => topic.id === dragged.id);
    const newIndex = queued.findIndex((topic) => topic.id === over.id);
    const next = arrayMove(queued, oldIndex, newIndex);
    qc.setQueryData<LearningTopic[]>(
      ["learningPath"],
      [...done, ...(active ? [active] : []), ...next],
    );
    reorder.mutate(
      next.map((topic) => topic.id),
      { onError: () => qc.invalidateQueries({ queryKey: ["learningPath"] }) },
    );
  };

  const submitTopic = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setPageError(null);
    try {
      await create.mutateAsync({ ...form, name: form.name.trim() });
      setForm({ name: "", description: "", icon: "📚", colorHex: "#6366f1" });
      setFormOpen(false);
    } catch (submissionError) {
      setPageError(
        submissionError instanceof Error
          ? submissionError.message
          : "Could not add the topic.",
      );
    }
  };

  const submitHours = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!active) return;
    const value = Number(hours);
    if (!Number.isFinite(value) || value <= 0) return;
    setPageError(null);
    try {
      await logHours.mutateAsync({ id: active.id, hours: value });
      setHours("1");
    } catch (submissionError) {
      setPageError(
        submissionError instanceof Error
          ? submissionError.message
          : "Could not log hours.",
      );
    }
  };

  const saveTopicHours = (totalHours: number) => {
    if (!active) return;
    setPageError(null);
    setTopicHours.mutate(
      { id: active.id, totalHours },
      {
        onError: (submissionError) =>
          setPageError(
            submissionError instanceof Error
              ? submissionError.message
              : "Could not update hours.",
          ),
      },
    );
  };

  const completeTopic = async () => {
    if (!confirmTopic) return;
    setPageError(null);
    try {
      await complete.mutateAsync(confirmTopic.id);
      setConfirmTopic(null);
    } catch (completionError) {
      setPageError(
        completionError instanceof Error
          ? completionError.message
          : "Could not complete the topic.",
      );
    }
  };

  const confirmDeleteTopic = async () => {
    if (!deleteTopic) return;
    setPageError(null);
    try {
      await remove.mutateAsync(deleteTopic.id);
      setDeleteTopic(null);
    } catch (deletionError) {
      setPageError(
        deletionError instanceof Error
          ? deletionError.message
          : "Could not delete the topic.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Path"
        description="Move through one focused topic at a time, turn study hours into skill nodes, and keep your next quest visible."
        actions={
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="min-h-11 rounded-xl bg-gold-500 px-4 py-2 text-sm font-semibold text-surface-950 hover:bg-gold-400"
          >
            + Add topic
          </button>
        }
      />
      {pageError && (
        <p
          role="alert"
          className="rounded-xl border border-coral-400/40 bg-coral-400/10 px-4 py-3 text-sm text-coral-400"
        >
          {pageError}
        </p>
      )}

      {done.length > 0 && (
        <section className="rounded-2xl border border-surface-700 bg-surface-800">
          <button
            type="button"
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((open) => !open)}
            className="flex min-h-14 w-full items-center justify-between gap-4 px-5 text-start"
          >
            <span>
              <span className="me-2">🏆</span>
              <span className="font-display font-semibold text-white">
                Mastered topics
              </span>
              <span className="ms-2 font-mono text-xs text-slate-500">
                {done.length}
              </span>
            </span>
            <span className="text-slate-500">{historyOpen ? "⌃" : "⌄"}</span>
          </button>
          {historyOpen && (
            <div className="divide-y divide-surface-700 border-t border-surface-700">
              {done.map((topic) => (
                <DoneTopic
                  key={topic.id}
                  topic={topic}
                  onReopen={() => uncomplete.mutate(topic.id)}
                  reopening={uncomplete.isPending}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {active ? (
        <ActiveTopic
          topic={active}
          hours={hours}
          setHours={setHours}
          onLog={submitHours}
          onComplete={() => setConfirmTopic(active)}
          logging={logHours.isPending}
          setting={setTopicHours.isPending}
          onSetHours={saveTopicHours}
        />
      ) : (
        <EmptyActiveState onAdd={() => setFormOpen(true)} />
      )}

      <section aria-labelledby="queued-heading" className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-violet-400">
              Next in line
            </p>
            <h2
              id="queued-heading"
              className="mt-1 font-display text-xl font-semibold text-white"
            >
              Queued topics
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-500">
            {queued.length} waiting
          </span>
        </div>
        {queued.length > 0 ? (
          <QueueList
            topics={queued}
            onDragEnd={handleDragEnd}
            onUpdate={(id, body) => update.mutate({ id, body })}
            onDelete={(id) =>
              setDeleteTopic(data.find((topic) => topic.id === id) ?? null)
            }
          />
        ) : (
          <p className="rounded-2xl border border-dashed border-surface-600 px-5 py-8 text-center text-sm text-slate-500">
            Your next chapter will appear here.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-dashed border-gold-500/50 bg-gold-500/5 p-5">
        <button
          type="button"
          onClick={() => setFormOpen((open) => !open)}
          className="min-h-11 w-full text-start font-display font-semibold text-gold-400"
        >
          + Add topic to the end of your path
        </button>
        {formOpen && (
          <TopicForm
            form={form}
            setForm={setForm}
            onSubmit={submitTopic}
            saving={create.isPending}
          />
        )}
      </section>

      <Modal
        open={Boolean(confirmTopic)}
        onClose={() => setConfirmTopic(null)}
        title="Complete this topic?"
      >
        <p className="text-sm leading-6 text-slate-300">
          Marking <strong className="text-white">{confirmTopic?.name}</strong>{" "}
          complete awards topic mastery XP and promotes the next queued topic.
          You can reopen it later from the mastered list.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setConfirmTopic(null)}
            className="min-h-11 rounded-xl border border-surface-600 px-4 text-sm font-semibold text-slate-300 hover:border-slate-400"
          >
            Keep studying
          </button>
          <button
            type="button"
            disabled={complete.isPending}
            onClick={() => void completeTopic()}
            className="min-h-11 rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950 hover:bg-gold-400 disabled:opacity-50"
          >
            {complete.isPending ? "Completing topic..." : "Mark topic complete"}
          </button>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTopic)}
        onClose={() => setDeleteTopic(null)}
        title="Delete this topic?"
      >
        <p className="text-sm leading-6 text-slate-300">
          Deleting <strong className="text-white">{deleteTopic?.name}</strong>{" "}
          removes it from your path. Logged hours and progress on it will be
          lost.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setDeleteTopic(null)}
            className="min-h-11 rounded-xl border border-surface-600 px-4 text-sm font-semibold text-slate-300 hover:border-slate-400"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => void confirmDeleteTopic()}
            className="min-h-11 rounded-xl bg-coral-400 px-4 text-sm font-semibold text-surface-950 hover:bg-coral-300 disabled:opacity-50"
          >
            {remove.isPending ? "Deleting..." : "Delete topic"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function LearningPathSkeleton() {
  return (
    <div className="space-y-5">
      <SkeletonCard className="h-24" />
      <SkeletonCard className="h-64" />
      <SkeletonCard className="h-20" />
      <SkeletonCard className="h-20" />
    </div>
  );
}

function DoneTopic({
  topic,
  onReopen,
  reopening,
}: {
  topic: LearningTopic;
  onReopen: () => void;
  reopening: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <span className="text-xl">{topic.icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-300">
          {topic.name}
        </p>
        <p className="font-mono text-[10px] text-slate-500">
          Completed{" "}
          {topic.completedAt
            ? new Date(topic.completedAt).toLocaleDateString()
            : ""}
        </p>
      </div>
      <span className="text-teal-400">✓</span>
      <button
        type="button"
        disabled={reopening}
        onClick={onReopen}
        className="min-h-9 rounded-lg px-2 text-xs font-semibold text-gold-400 hover:bg-gold-500/10 disabled:opacity-50"
      >
        {reopening ? "Reopening..." : "Reopen"}
      </button>
    </div>
  );
}

function EmptyActiveState({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="rounded-2xl border border-gold-500/40 bg-gold-500/5 p-6 sm:p-8">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-400">
        No active topic
      </p>
      <h2 className="mt-3 font-display text-2xl font-semibold text-white">
        Add your next topic to continue.
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
        Your mastered topics stay in the record. Add a new chapter and it will
        become active automatically.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-5 min-h-11 rounded-xl bg-gold-500 px-4 py-2 text-sm font-semibold text-surface-950 hover:bg-gold-400"
      >
        Add your next topic
      </button>
    </section>
  );
}

function ActiveTopic({
  topic,
  hours,
  setHours,
  onLog,
  onComplete,
  logging,
  setting,
  onSetHours,
}: {
  topic: LearningTopic;
  hours: string;
  setHours: (value: string) => void;
  onLog: (event: React.FormEvent) => void;
  onComplete: () => void;
  logging: boolean;
  setting: boolean;
  onSetHours: (totalHours: number) => void;
}) {
  const [editingTotal, setEditingTotal] = useState(false);
  const [totalDraft, setTotalDraft] = useState("");
  const startEditTotal = () => {
    setTotalDraft(topic.totalHoursLogged.toFixed(1));
    setEditingTotal(true);
  };
  const saveTotal = () => {
    const value = Number(totalDraft);
    if (Number.isFinite(value) && value >= 0) onSetHours(value);
    setEditingTotal(false);
  };
  return (
    <section className="rounded-2xl border border-gold-500/50 bg-surface-800 p-5 shadow-[0_0_30px_rgba(240,192,64,0.08)] sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl"
            style={{ backgroundColor: `${topic.colorHex}33` }}
          >
            {topic.icon}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-400">
              Active topic
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
              {topic.name}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {topic.description ||
                "Keep building practical skill in this chapter."}
            </p>
          </div>
        </div>
        <div className="shrink-0 sm:text-end">
          {editingTotal ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <input
                aria-label="Total logged hours"
                type="number"
                min={0}
                step="0.5"
                value={totalDraft}
                onChange={(event) => setTotalDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    saveTotal();
                  }
                }}
                className="min-h-11 w-28 rounded-xl border border-surface-600 bg-surface-900 px-3 text-end font-mono text-xl font-semibold text-gold-400"
              />
              <button
                type="button"
                disabled={setting}
                onClick={saveTotal}
                className="min-h-11 rounded-xl bg-gold-500 px-3 text-sm font-semibold text-surface-950 disabled:opacity-50"
              >
                {setting ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setEditingTotal(false)}
                className="min-h-11 rounded-xl border border-surface-600 px-3 text-sm font-semibold text-slate-300 hover:border-slate-400"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startEditTotal}
              title="Edit total logged hours"
              className="flex flex-col items-end"
            >
              <p className="font-mono text-3xl font-semibold text-gold-400 hover:text-gold-300">
                {topic.totalHoursLogged.toFixed(1)}h
              </p>
              <p className="text-xs uppercase tracking-wider text-slate-500 underline decoration-dotted underline-offset-4 hover:text-slate-400">
                total logged · edit
              </p>
            </button>
          )}
        </div>
      </div>
      <div className="mt-6">
        <div className="flex justify-between gap-3 text-xs">
          <span className="font-medium text-slate-300">
            {topic.nextNode
              ? `Next: ${topic.nextNode.name}`
              : "All skill nodes unlocked"}
          </span>
          <span className="font-mono text-slate-500">
            {topic.unlockedCount}/{topic.totalNodes} nodes
          </span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface-700">
          <div
            className="h-full rounded-full bg-gold-500 transition-all"
            style={{
              width: `${Math.max(0, Math.min(100, topic.progressToNextNode * 100))}%`,
            }}
          />
        </div>
        {topic.nextNode && (
          <p className="mt-2 text-xs text-slate-500">
            {topic.nextNode.hoursRemaining.toFixed(1)}h until{" "}
            {topic.nextNode.name}
          </p>
        )}
      </div>
      <div className="mt-6 flex flex-col gap-3 border-t border-surface-700 pt-5 sm:flex-row sm:items-end sm:justify-between">
        <form
          onSubmit={onLog}
          className="flex flex-1 flex-col gap-2 sm:max-w-sm"
        >
          <label
            htmlFor="hours-today"
            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Hours today
          </label>
          <div className="flex gap-2">
            <input
              id="hours-today"
              type="number"
              min="0.1"
              step="0.1"
              value={hours}
              onChange={(event) => setHours(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 font-mono text-white"
            />
            <button
              type="submit"
              disabled={logging}
              className="min-h-11 rounded-xl bg-teal-400 px-4 text-sm font-semibold text-surface-950 hover:bg-teal-300 disabled:opacity-50"
            >
              {logging ? "Logging..." : "Log hours"}
            </button>
          </div>
        </form>
        <button
          type="button"
          onClick={onComplete}
          className="min-h-11 rounded-xl border border-coral-400/60 px-4 text-sm font-semibold text-coral-400 hover:bg-coral-400/10"
        >
          Mark topic complete
        </button>
      </div>
    </section>
  );
}

function QueueList({
  topics,
  onDragEnd,
  onUpdate,
  onDelete,
}: {
  topics: LearningTopic[];
  onDragEnd: (event: DragEndEvent) => void;
  onUpdate: (
    id: string,
    body: Partial<{
      name: string;
      description: string;
      icon: string;
      colorHex: string;
    }>,
  ) => void;
  onDelete: (id: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={topics.map((topic) => topic.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-3">
          {topics.map((topic) => (
            <SortableTopic
              key={topic.id}
              topic={topic}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableTopic({
  topic,
  onUpdate,
  onDelete,
}: {
  topic: LearningTopic;
  onUpdate: (
    id: string,
    body: Partial<{
      name: string;
      description: string;
      icon: string;
      colorHex: string;
    }>,
  ) => void;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: topic.id });
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(topic.name);
  const [description, setDescription] = useState(topic.description);
  const [icon, setIcon] = useState(topic.icon);
  const [colorHex, setColorHex] = useState(topic.colorHex);
  const style = { transform: CSS.Transform.toString(transform), transition };
  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl border border-surface-700 bg-surface-800 p-4 ${isDragging ? "z-10 opacity-70 shadow-2xl" : ""}`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Drag ${topic.name}`}
          {...attributes}
          {...listeners}
          className="flex h-11 w-11 shrink-0 cursor-grab items-center justify-center rounded-xl text-lg text-slate-500 hover:bg-surface-700 hover:text-white"
        >
          ⠿
        </button>
        <span className="text-2xl">{topic.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-semibold text-white">
            {topic.name}
          </p>
          <p className="truncate text-xs text-slate-500">
            {topic.description || "Queued for a future chapter"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((open) => !open)}
          className="min-h-10 rounded-lg px-3 text-xs font-semibold text-gold-400 hover:bg-gold-500/10"
        >
          {editing ? "Close" : "Edit"}
        </button>
        <button
          type="button"
          onClick={() => onDelete(topic.id)}
          className="min-h-10 rounded-lg px-2 text-xs font-semibold text-coral-400 hover:bg-coral-400/10"
        >
          Delete
        </button>
      </div>
      {editing && (
        <div className="mt-4 space-y-3 border-t border-surface-700 pt-4">
          <label className="block text-xs text-slate-400">
            Topic name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
            />
          </label>
          <label className="block text-xs text-slate-400">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1 min-h-20 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 py-2 text-base text-white"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {EMOJIS.map((emoji) => (
              <button
                type="button"
                key={emoji}
                onClick={() => setIcon(emoji)}
                className={`h-9 w-9 rounded-lg ${icon === emoji ? "bg-gold-500/20 ring-1 ring-gold-400" : "bg-surface-900 hover:bg-surface-700"}`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button
                type="button"
                aria-label={`Use ${color}`}
                key={color}
                onClick={() => setColorHex(color)}
                className="h-8 w-8 rounded-full border-2"
                style={{
                  backgroundColor: color,
                  borderColor: colorHex === color ? "white" : "transparent",
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdate(topic.id, {
                name: name.trim(),
                description,
                icon,
                colorHex,
              });
              setEditing(false);
            }}
            className="min-h-11 rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950"
          >
            Save topic
          </button>
        </div>
      )}
    </article>
  );
}

function TopicForm({
  form,
  setForm,
  onSubmit,
  saving,
}: {
  form: { name: string; description: string; icon: string; colorHex: string };
  setForm: (value: {
    name: string;
    description: string;
    icon: string;
    colorHex: string;
  }) => void;
  onSubmit: (event: React.FormEvent) => void;
  saving: boolean;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 space-y-4 border-t border-surface-700 pt-4"
    >
      <div className="flex gap-2">
        <input
          aria-label="Topic icon"
          value={form.icon}
          onChange={(event) => setForm({ ...form, icon: event.target.value })}
          className="min-h-11 w-14 rounded-xl border border-surface-600 bg-surface-900 text-center text-xl"
          maxLength={2}
        />
        <input
          aria-label="Topic name"
          required
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          placeholder="Topic name"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-surface-600 bg-surface-900 px-3 text-base text-white"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {EMOJIS.map((emoji) => (
          <button
            type="button"
            key={emoji}
            onClick={() => setForm({ ...form, icon: emoji })}
            className={`h-9 w-9 rounded-lg ${form.icon === emoji ? "bg-gold-500/20 ring-1 ring-gold-400" : "bg-surface-900 hover:bg-surface-700"}`}
          >
            {emoji}
          </button>
        ))}
      </div>
      <label className="block text-xs text-slate-400">
        Description
        <textarea
          value={form.description}
          onChange={(event) =>
            setForm({ ...form, description: event.target.value })
          }
          className="mt-1 min-h-20 w-full rounded-xl border border-surface-600 bg-surface-900 px-3 py-2 text-base text-white"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {COLORS.map((color) => (
          <button
            type="button"
            aria-label={`Use ${color}`}
            key={color}
            onClick={() => setForm({ ...form, colorHex: color })}
            className="h-8 w-8 rounded-full border-2"
            style={{
              backgroundColor: color,
              borderColor: form.colorHex === color ? "white" : "transparent",
            }}
          />
        ))}
      </div>
      <button
        type="submit"
        disabled={saving}
        className="min-h-11 rounded-xl bg-gold-500 px-4 text-sm font-semibold text-surface-950 disabled:opacity-50"
      >
        {saving ? "Adding topic..." : "Add topic"}
      </button>
    </form>
  );
}
